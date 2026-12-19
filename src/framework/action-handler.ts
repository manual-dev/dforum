import { getContext } from './http.ts'
import { getApiFunction } from './jsx.ts'

import { StatusCodes } from 'http-status-codes'
import { ReadableStream } from 'node:stream/web'
import { MIMEType } from 'node:util'

import type { IncomingMessage, ServerResponse } from 'node:http'

const FORM_LIMITS = new Map<string, number>([
  ['application/x-www-form-urlencoded', 1_000_000],
  ['multipart/form-data', 10 * 1024 * 1024 + 65_536]
])

function getRequestOrigin(
  request: IncomingMessage
): string | undefined {
  const protocol = request.headers['x-forwarded-proto'] ?? 'http'
  const host =
    request.headers['x-forwarded-host'] ?? request.headers.host

  if (!host) {
    return undefined
  }

  return URL.parse(`${protocol}://${host}`)?.origin
}

function isSameOriginPost(request: IncomingMessage): boolean {
  const expectedOrigin = getRequestOrigin(request)
  const origin = request.headers.origin

  if (origin) {
    return Boolean(expectedOrigin) && origin === expectedOrigin
  }

  const fetchSite = request.headers['sec-fetch-site']

  if (fetchSite) {
    return fetchSite === 'same-origin' || fetchSite === 'none'
  }

  return true
}

function getSafeRedirectLocation(request: IncomingMessage): string {
  const referer = request.headers.referer
  const url = referer ? URL.parse(referer) : undefined
  const expectedOrigin = getRequestOrigin(request)

  if (!url || (expectedOrigin && url.origin !== expectedOrigin)) {
    return '/'
  }

  return `${url.pathname}${url.search}`
}

function getFormFields(
  form: FormData
): Record<string, FormDataEntryValue | FormDataEntryValue[]> {
  const fields = new Map<
    string,
    FormDataEntryValue | FormDataEntryValue[]
  >()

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

async function* readBodyWithLimit(
  request: IncomingMessage,
  limit: number
): AsyncGenerator<Buffer> {
  let size = 0

  for await (const chunk of request.iterator({
    destroyOnReturn: false
  })) {
    const buffer = chunk as Buffer

    size += buffer.length

    if (size > limit) {
      throw new RangeError('Form is too large.')
    }

    yield buffer
  }
}

function parseMIMEType(value: string): MIMEType | undefined {
  try {
    return new MIMEType(value)
  } catch (error) {
    if (error instanceof TypeError) {
      return undefined
    }

    throw error
  }
}

async function readForm(
  request: IncomingMessage,
  response: ServerResponse
): Promise<FormData | undefined> {
  const contentType = request.headers['content-type']
  const parsedType = contentType
    ? parseMIMEType(contentType)
    : undefined
  const limit = parsedType
    ? FORM_LIMITS.get(parsedType.essence)
    : undefined

  if (!limit || !contentType) {
    request.resume()
    response
      .writeHead(StatusCodes.UNSUPPORTED_MEDIA_TYPE, {
        'Content-Type': 'text/plain; charset=utf-8'
      })
      .end('Expected form data.')

    return undefined
  }

  try {
    const body = ReadableStream.from(
      readBodyWithLimit(request, limit)
    ) as unknown as BodyInit

    return await new Response(body, {
      headers: { 'Content-Type': contentType }
    }).formData()
  } catch (error) {
    if (error instanceof RangeError) {
      request.resume()
      response
        .writeHead(StatusCodes.REQUEST_TOO_LONG, {
          'Content-Type': 'text/plain; charset=utf-8'
        })
        .end(error.message)

      return undefined
    }

    if (error instanceof TypeError) {
      request.resume()
      response
        .writeHead(StatusCodes.BAD_REQUEST, {
          'Content-Type': 'text/plain; charset=utf-8'
        })
        .end('Invalid form data.')

      return undefined
    }

    throw error
  }
}

async function sendResult(
  response: ServerResponse,
  result: unknown,
  request: IncomingMessage,
  hasClientScript: boolean
): Promise<void> {
  if (response.writableEnded) {
    return
  }

  if (result === undefined) {
    if (hasClientScript) {
      response.writeHead(StatusCodes.NO_CONTENT).end()
    } else {
      response
        .writeHead(StatusCodes.SEE_OTHER, {
          Location: getSafeRedirectLocation(request)
        })
        .end()
    }

    return
  }

  if (result instanceof Response) {
    const body = Buffer.from(await result.arrayBuffer())
    const headers = Object.fromEntries(result.headers)

    response.writeHead(result.status, headers).end(body)

    return
  }

  response
    .writeHead(StatusCodes.OK, {
      'Content-Type': 'application/json; charset=utf-8'
    })
    .end(JSON.stringify(result))
}

export async function actionHandler(): Promise<void> {
  const { params, request, response } = getContext()

  response.setHeader('Cache-Control', 'no-store')

  const apiFunction = params.fn && getApiFunction(params.fn)

  if (!apiFunction) {
    request.resume()
    response
      .writeHead(StatusCodes.NOT_FOUND, {
        'Content-Type': 'text/plain; charset=utf-8'
      })
      .end('Method not found')

    return
  }

  if (request.method !== 'POST') {
    request.resume()
    response
      .writeHead(StatusCodes.METHOD_NOT_ALLOWED, {
        'Allow': 'POST',
        'Content-Type': 'text/plain; charset=utf-8'
      })
      .end('Method not allowed')

    return
  }

  if (!isSameOriginPost(request)) {
    request.resume()
    response
      .writeHead(StatusCodes.FORBIDDEN, {
        'Content-Type': 'text/plain; charset=utf-8'
      })
      .end('Cross-site POST rejected.')

    return
  }

  const form = await readForm(request, response)

  if (!form) {
    return
  }

  const hasClientScript = form.has('_dforum_client')

  form.delete('_dforum_client')

  const result = await apiFunction({ data: getFormFields(form) })

  await sendResult(response, result, request, hasClientScript)
}
