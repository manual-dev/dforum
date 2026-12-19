import { getContext } from './http.ts'
import {
  getMedia,
  MAX_UPLOAD_BYTES,
  ORIGINALS_DIR,
  saveMedia,
  VARIANTS_DIR
} from './media.ts'

import { StatusCodes } from 'http-status-codes'
import { contentType } from 'mime-types'
import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import type { IncomingMessage } from 'node:http'
import path from 'node:path'
import { ReadableStream } from 'node:stream/web'
import { MIMEType } from 'node:util'

const MAX_MULTIPART_BYTES = MAX_UPLOAD_BYTES * 10 + 65_536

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
      throw new RangeError('Upload is too large.')
    }

    yield buffer
  }
}

export async function uploadHandler(): Promise<void> {
  const { request, response } = getContext()

  response.setHeader('Cache-Control', 'no-store')

  if (request.method !== 'POST') {
    request.resume()
    response
      .writeHead(StatusCodes.METHOD_NOT_ALLOWED, {
        Allow: 'POST',
        'Content-Type': 'text/plain; charset=utf-8'
      })
      .end('Method not allowed')

    return
  }

  const rawContentType = request.headers['content-type']
  const parsedType = rawContentType
    ? MIMEType.parse(rawContentType)
    : undefined

  if (
    !rawContentType ||
    parsedType?.essence !== 'multipart/form-data'
  ) {
    request.resume()
    response
      .writeHead(StatusCodes.UNSUPPORTED_MEDIA_TYPE, {
        'Content-Type': 'text/plain; charset=utf-8'
      })
      .end('Expected multipart/form-data.')

    return
  }

  let form: FormData

  try {
    form = await new Response(
      ReadableStream.from(
        readBodyWithLimit(request, MAX_MULTIPART_BYTES)
      ),
      { headers: { 'Content-Type': rawContentType } }
    ).formData()
  } catch (error) {
    request.resume()

    if (error instanceof RangeError) {
      response
        .writeHead(StatusCodes.REQUEST_TOO_LONG, {
          'Content-Type': 'text/plain; charset=utf-8'
        })
        .end(error.message)

      return
    }

    response
      .writeHead(StatusCodes.BAD_REQUEST, {
        'Content-Type': 'text/plain; charset=utf-8'
      })
      .end('Invalid multipart upload.')

    return
  }

  const files = form
    .getAll('file')
    .filter(
      (entry): entry is File =>
        entry instanceof File && entry.size > 0
    )

    if (!files.length) {
      response
        .writeHead(StatusCodes.BAD_REQUEST, {
          'Content-Type': 'text/plain; charset=utf-8'
        })
        .end('Missing file field.')

      return
    }

    const results = await Promise.all(
      files.map(async (file) => ({
        filename: file.name,
        record: await saveMedia({ file })
      }))
    )
    const items = results.flatMap((result) =>
      result.record ? [result.record] : []
    )
    const rejected = results.flatMap((result) =>
      result.record ? [] : [result.filename]
    )

      if (!items.length) {
        response
          .writeHead(StatusCodes.UNSUPPORTED_MEDIA_TYPE, {
            'Content-Type': 'text/plain; charset=utf-8'
          })
          .end('Unsupported or oversized image.')

        return
      }

      response
        .writeHead(StatusCodes.CREATED, {
          'Content-Type': 'application/json; charset=utf-8'
        })
        .end(JSON.stringify({ items, rejected }))
    }

    export async function mediaHandler(): Promise<void> {
      const { params, request, response } = getContext()

      if (request.method !== 'GET' && request.method !== 'HEAD') {
        response
          .writeHead(StatusCodes.METHOD_NOT_ALLOWED, {
            Allow: 'GET, HEAD'
          })
          .end()

        return
      }

      const fileName = params.file ?? ''
      const filePath = path.resolve(VARIANTS_DIR, fileName)

      if (
        !fileName ||
        path.dirname(filePath) !== VARIANTS_DIR ||
        !filePath.startsWith(`${VARIANTS_DIR}${path.sep}`)
      ) {
        response.writeHead(StatusCodes.NOT_FOUND).end()

        return
      }

      const stats = await stat(filePath).catch(() => undefined)

      if (!stats?.isFile()) {
        response.writeHead(StatusCodes.NOT_FOUND).end()

        return
      }

      const etag = `W/"${stats.size.toString(16)}-${Math.trunc(stats.mtimeMs).toString(16)}"`
      const headers: Record<string, string | number> = {
        'Cache-Control': 'public, max-age=31536000, immutable',
        'Content-Type':
          contentType(path.extname(filePath)) ||
          'application/octet-stream',
        'Content-Length': stats.size,
        'ETag': etag
      }

      if (request.headers['if-none-match'] === etag) {
        response.writeHead(StatusCodes.NOT_MODIFIED, headers).end()

        return
      }

      response.writeHead(StatusCodes.OK, headers)

      if (request.method === 'HEAD') {
        response.end()

        return
      }

      createReadStream(filePath).pipe(response)
    }

    export async function originalMediaHandler(): Promise<void> {
      const { params, request, response } = getContext()

      if (request.method !== 'GET') {
        response
          .writeHead(StatusCodes.METHOD_NOT_ALLOWED, { Allow: 'GET' })
          .end()

        return
      }

      const id = Number(params.id)
      const record = Number.isInteger(id) && id > 0 ? getMedia(id) : undefined

      if (!record) {
        response.writeHead(StatusCodes.NOT_FOUND).end()

        return
      }

      const filePath = path.join(ORIGINALS_DIR, record.originalHash)
      const stats = await stat(filePath).catch(() => undefined)

      if (!stats?.isFile()) {
        response.writeHead(StatusCodes.NOT_FOUND).end()

        return
      }

      const ext = record.mimeType.split('/')[1] ?? 'bin'

      response.writeHead(StatusCodes.OK, {
        'Cache-Control': 'private, no-store',
        'Content-Type': record.mimeType,
        'Content-Length': stats.size,
        'Content-Disposition': `attachment; filename="original-${record.id}.${ext}"`
      })

      createReadStream(filePath).pipe(response)
    }
