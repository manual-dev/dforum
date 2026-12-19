import { getContext } from './http.js'
import { getApiFunction } from './jsx.js'

import { StatusCodes } from 'http-status-codes'
import { ReadableStream } from 'node:stream/web'
import { MIMEType } from 'node:util'

const FORM_LIMITS = new Map([
  ['application/x-www-form-urlencoded', 1_000_000],
  ['multipart/form-data', 10 * 1024 * 1024 + 65_536]
])

function getFormFields(form) {
  const fields = new Map()

  for (const [name, value] of form) {
    const previous = fields.get(name)

    if (previous === undefined) {
      fields.set(name, value)
    } else if (Array.isArray(previous)) {
      previous.push(value)
    } else {
      fields.set(name, [previous, value])
    }
  }

  return Object.fromEntries(fields)
}

async function* formBody(limit) {
  const { request } = getContext()

  let size = 0

  for await (const chunk of request.iterator({
    destroyOnReturn: false
  })) {
    size += chunk.length

    if (size > limit) {
      throw new RangeError('Form is too large.')
    }

    yield chunk
  }
}

async function readForm() {
  const { request, response } = getContext()

  try {
    const contentType = request.headers['content-type']
    const limit =
      contentType &&
      FORM_LIMITS.get(new MIMEType(contentType).essence)

    if (!limit) {
      request.resume()
      response
        .writeHead(StatusCodes.UNSUPPORTED_MEDIA_TYPE)
        .end('Expected form data.')

      return
    }

    return await new Response(ReadableStream.from(formBody(limit)), {
      headers: { 'Content-Type': contentType }
    }).formData()
  } catch (error) {
    if (error instanceof RangeError) {
      request.resume()
      response
        .writeHead(StatusCodes.REQUEST_TOO_LONG)
        .end(error.message)

      return
    }

    if (error instanceof TypeError) {
      request.resume()
      response
        .writeHead(StatusCodes.BAD_REQUEST)
        .end('Invalid form data.')

      return
    }

    throw error
  }
}

function redirectToReferer(request, response) {
  const referer = request.headers.referer
  const url = referer ? URL.parse(referer) : undefined
  const location = url ? `${url.pathname}${url.search}` : '/'

  response
    .writeHead(StatusCodes.SEE_OTHER, { Location: location })
    .end()
}

export async function apiHandler() {
  const { params, request, response } = getContext()

  response.setHeader('Cache-Control', 'no-store')

  const apiFunction = params.fn && getApiFunction(params.fn)

  if (!apiFunction) {
    request.resume()
    response.writeHead(StatusCodes.NOT_FOUND).end('Method not found')

    return
  }

  if (request.method !== 'POST') {
    request.resume()
    response
      .writeHead(StatusCodes.METHOD_NOT_ALLOWED, { Allow: 'POST' })
      .end('Method not allowed')

    return
  }

  const form = await readForm()

  if (!form) {
    return
  }

  const hasClientScript = form.has('_dforum_client')

  form.delete('_dforum_client')

  const result = await apiFunction({ data: getFormFields(form) })

  if (result === undefined && !response.writableEnded) {
    if (hasClientScript) {
      response.writeHead(StatusCodes.NO_CONTENT).end()
    } else {
      redirectToReferer(request, response)
    }
  }
}
