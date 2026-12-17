import {
  getContext,
  HTTP_HEADER,
  HTTP_STATUS
} from '../http/index.jsx'
import { ReadableStream } from 'node:stream/web'
import { MIMEType } from 'node:util'

const limits = new Map([
  ['application/x-www-form-urlencoded', 1_000_000],
  ['multipart/form-data', 10 * 1024 * 1024 + 65_536]
])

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

export default async function readForm() {
  const { request, response } = getContext()

  try {
    const contentType = request.headers['content-type']
    const limit =
      contentType && limits.get(new MIMEType(contentType).essence)

    if (!limit) {
      request.resume()
      response
        .writeHead(HTTP_STATUS.UNSUPPORTED_MEDIA_TYPE)
        .end('Expected form data.')

      return
    }

    return await new Response(ReadableStream.from(formBody(limit)), {
      headers: { [HTTP_HEADER.CONTENT_TYPE]: contentType }
    }).formData()
  } catch (error) {
    if (error instanceof RangeError) {
      request.resume()
      response
        .writeHead(HTTP_STATUS.PAYLOAD_TOO_LARGE)
        .end(error.message)

      return
    }

    if (error instanceof TypeError) {
      request.resume()
      response
        .writeHead(HTTP_STATUS.BAD_REQUEST)
        .end('Invalid form data.')

      return
    }

    throw error
  }
}
