import { getContext } from './context.ts'
import {
  getMedia,
  MAX_UPLOAD_BYTES,
  ORIGINALS_DIR,
  saveMedia,
  VARIANTS_DIR
} from './media.ts'

import { StatusCodes } from 'http-status-codes'
import path from 'node:path'

const MAX_MULTIPART_BYTES = MAX_UPLOAD_BYTES * 10 + 65_536

function textResponse(status: number, message: string): Response {
  return new Response(message, {
    status,
    headers: {
      'Cache-Control': 'no-store',
      'Content-Type': 'text/plain; charset=utf-8'
    }
  })
}

export async function uploadHandler(): Promise<Response> {
  const { request } = getContext()

  if (request.method !== 'POST') {
    return new Response('Method not allowed', {
      status: StatusCodes.METHOD_NOT_ALLOWED,
      headers: {
        'Allow': 'POST',
        'Cache-Control': 'no-store',
        'Content-Type': 'text/plain; charset=utf-8'
      }
    })
  }

  const rawContentType = request.headers.get('content-type')
  const essence = rawContentType?.split(';')[0]?.trim().toLowerCase()

  if (!rawContentType || essence !== 'multipart/form-data') {
    return textResponse(
      StatusCodes.UNSUPPORTED_MEDIA_TYPE,
      'Expected multipart/form-data.'
    )
  }

  const contentLength = Number(request.headers.get('content-length'))

  if (
    Number.isFinite(contentLength) &&
    contentLength > MAX_MULTIPART_BYTES
  ) {
    return textResponse(
      StatusCodes.REQUEST_TOO_LONG,
      'Upload is too large.'
    )
  }

  let form: FormData

  try {
    const raw = await request.arrayBuffer()

    if (raw.byteLength > MAX_MULTIPART_BYTES) {
      return textResponse(
        StatusCodes.REQUEST_TOO_LONG,
        'Upload is too large.'
      )
    }

    form = await new Response(raw, {
      headers: { 'Content-Type': rawContentType }
    }).formData()
  } catch {
    return textResponse(
      StatusCodes.BAD_REQUEST,
      'Invalid multipart upload.'
    )
  }

  const files = form
    .getAll('file')
    .filter(
      (entry): entry is File =>
        entry instanceof File && entry.size > 0
    )

  if (!files.length) {
    return textResponse(
      StatusCodes.BAD_REQUEST,
      'Missing file field.'
    )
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
    return textResponse(
      StatusCodes.UNSUPPORTED_MEDIA_TYPE,
      'Unsupported or oversized image.'
    )
  }

  return new Response(JSON.stringify({ items, rejected }), {
    status: StatusCodes.CREATED,
    headers: {
      'Cache-Control': 'no-store',
      'Content-Type': 'application/json; charset=utf-8'
    }
  })
}

export async function mediaHandler(): Promise<Response> {
  const { params, request } = getContext()

  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response(null, {
      status: StatusCodes.METHOD_NOT_ALLOWED,
      headers: { Allow: 'GET, HEAD' }
    })
  }

  const fileName = params.file ?? ''
  const filePath = path.resolve(VARIANTS_DIR, fileName)

  if (
    !fileName ||
    path.dirname(filePath) !== VARIANTS_DIR ||
    !filePath.startsWith(`${VARIANTS_DIR}${path.sep}`)
  ) {
    return new Response(null, { status: StatusCodes.NOT_FOUND })
  }

  const file = Bun.file(filePath)

  if (!(await file.exists())) {
    return new Response(null, { status: StatusCodes.NOT_FOUND })
  }

  const etag = `W/"${file.size.toString(16)}-${Math.trunc(file.lastModified).toString(16)}"`
  const headers: Record<string, string> = {
    'Cache-Control': 'public, max-age=31536000, immutable',
    'Content-Type': file.type || 'application/octet-stream',
    'Content-Length': String(file.size),
    'ETag': etag
  }

  if (request.headers.get('if-none-match') === etag) {
    return new Response(null, {
      status: StatusCodes.NOT_MODIFIED,
      headers
    })
  }

  return new Response(request.method === 'HEAD' ? null : file, {
    status: StatusCodes.OK,
    headers
  })
}

export async function originalMediaHandler(): Promise<Response> {
  const { params, request } = getContext()

  if (request.method !== 'GET') {
    return new Response(null, {
      status: StatusCodes.METHOD_NOT_ALLOWED,
      headers: { Allow: 'GET' }
    })
  }

  const id = Number(params.id)
  const record =
    Number.isInteger(id) && id > 0 ? getMedia(id) : undefined

  if (!record) {
    return new Response(null, { status: StatusCodes.NOT_FOUND })
  }

  const file = Bun.file(path.join(ORIGINALS_DIR, record.originalHash))

  if (!(await file.exists())) {
    return new Response(null, { status: StatusCodes.NOT_FOUND })
  }

  const ext = record.mimeType.split('/')[1] ?? 'bin'

  return new Response(file, {
    status: StatusCodes.OK,
    headers: {
      'Cache-Control': 'private, no-store',
      'Content-Type': record.mimeType,
      'Content-Length': String(file.size),
      'Content-Disposition': `attachment; filename="original-${record.id}.${ext}"`
    }
  })
}
