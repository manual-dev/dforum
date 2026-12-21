import { getContext } from './context.ts'
import { getMedia, ORIGINALS_DIR, saveMedia } from './media.ts'

import { StatusCodes } from 'http-status-codes'
import path from 'node:path'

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

  let form: FormData

  try {
    form = await request.formData()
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

  return Response.json(
    { items, rejected },
    {
      status: StatusCodes.CREATED,
      headers: { 'Cache-Control': 'no-store' }
    }
  )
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
      'Content-Disposition': `attachment; filename="original-${record.id}.${ext}"`
    }
  })
}
