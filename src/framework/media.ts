import { db } from '#database'

import path from 'node:path'

export const MEDIA_DIR = path.resolve('data/media')
export const ORIGINALS_DIR = path.join(MEDIA_DIR, 'originals')
export const VARIANTS_DIR = path.join(MEDIA_DIR, 'variants')

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024
const MAX_INPUT_PIXELS = 40_000_000
const MAX_EDGE = 2560
const RESPONSIVE_WIDTHS = [128, 256, 480, 768, 1280, 1920]
const ALLOWED_FORMATS = new Set([
  'image/jpeg',
  'image/png',
  'image/webp'
])

export interface MediaVariantRecord {
  id: number
  hash: string
  mimeType: string
  format: string
  size: number
  width: number
  height: number
  url: string
}

export interface MediaRecord {
  id: number
  ownerId: number
  filename: string
  mimeType: string
  originalHash: string
  size: number
  width: number
  height: number
  createdAt: string
  originalUrl: string
  variants: MediaVariantRecord[]
}

interface PreparedVariant {
  data: Uint8Array
  hash: string
  mimeType: string
  format: string
  width: number
  height: number
}

interface PreparedImage {
  mimeType: string
  width: number
  height: number
  variants: PreparedVariant[]
}

export interface SaveMediaOptions {
  file: File
  ownerId?: number
}

function sha256Hex(data: Uint8Array): string {
  return new Bun.CryptoHasher('sha256').update(data).digest('hex')
}

async function prepareImage(
  data: Uint8Array
): Promise<PreparedImage | undefined> {
  let metadata: { width: number; height: number; format: string }

  try {
    metadata = await new Bun.Image(data, {
      maxPixels: MAX_INPUT_PIXELS
    }).metadata()
  } catch {
    return undefined
  }

  const mimeType =
    metadata.format === 'jpg'
      ? 'image/jpeg'
      : `image/${metadata.format}`

  if (!ALLOWED_FORMATS.has(mimeType)) {
    return undefined
  }

  const clampedWidth = Math.min(metadata.width, MAX_EDGE)
  const widths = RESPONSIVE_WIDTHS.filter((w) => w < clampedWidth)

  widths.push(clampedWidth)

  const variants = await Promise.all(
    widths.map(async (width): Promise<PreparedVariant> => {
      const encoded = await new Bun.Image(data, {
        maxPixels: MAX_INPUT_PIXELS
      })
        .resize(width)
        .webp({ quality: 80 })
        .bytes()
      const info = await new Bun.Image(encoded).metadata()

      return {
        data: encoded,
        hash: sha256Hex(encoded),
        mimeType: 'image/webp',
        format: 'webp',
        width: info.width,
        height: info.height
      }
    })
  )

  return {
    mimeType,
    width: metadata.width,
    height: metadata.height,
    variants
  }
}

function mapMediaRow(row: Record<string, unknown>): MediaRecord {
  const id = Number(row.id)
  const variantRows = db!
    .query(
      `
    SELECT id, hash, mime_type, format, size, width, height
    FROM media_variants
    WHERE media_id = ?
    ORDER BY width ASC
  `
    )
    .all(id) as Record<string, unknown>[]

  return {
    id,
    ownerId: Number(row.owner_id),
    filename: String(row.filename),
    mimeType: String(row.mime_type),
    originalHash: String(row.original_hash),
    size: Number(row.size),
    width: Number(row.width),
    height: Number(row.height),
    createdAt: String(row.created_at),
    originalUrl: `/media/${id}/original`,
    variants: variantRows.map((variant) => ({
      id: Number(variant.id),
      hash: String(variant.hash),
      mimeType: String(variant.mime_type),
      format: String(variant.format),
      size: Number(variant.size),
      width: Number(variant.width),
      height: Number(variant.height),
      url: `/media/variants/${variant.hash}.${variant.format}`
    }))
  }
}

export function getMedia(id: number): MediaRecord | undefined {
  const row = db!
    .query(
      `
    SELECT id, owner_id, filename, mime_type, original_hash, size, width, height, created_at
    FROM media
    WHERE id = ?
  `
    )
    .get(id) as Record<string, unknown> | undefined

  return row ? mapMediaRow(row) : undefined
}

export function listMedia(ownerId?: number): MediaRecord[] {
  const rows = (
    ownerId === undefined
      ? db!
          .query(
            `
          SELECT id, owner_id, filename, mime_type, original_hash, size, width, height, created_at
          FROM media
          ORDER BY id DESC
        `
          )
          .all()
      : db!
          .query(
            `
          SELECT id, owner_id, filename, mime_type, original_hash, size, width, height, created_at
          FROM media
          WHERE owner_id = ?
          ORDER BY id DESC
        `
          )
          .all(ownerId)
  ) as Record<string, unknown>[]

  return rows.map(mapMediaRow)
}

export async function saveMedia({
  file,
  ownerId = 0
}: SaveMediaOptions): Promise<MediaRecord | undefined> {
  if (!file.size || file.size > MAX_UPLOAD_BYTES) {
    return undefined
  }

  const data = new Uint8Array(await file.arrayBuffer())
  const digest = sha256Hex(data)
  const existing = db!
    .query(
      `
    SELECT id FROM media WHERE owner_id = ? AND original_hash = ?
  `
    )
    .get(ownerId, digest) as { id: number } | undefined

  if (existing) {
    return getMedia(Number(existing.id))
  }

  const prepared = await prepareImage(data)

  if (!prepared) {
    return undefined
  }

  await Promise.all([
    Bun.write(path.join(ORIGINALS_DIR, digest), data),
    ...prepared.variants.map((variant) =>
      Bun.write(
        path.join(VARIANTS_DIR, `${variant.hash}.${variant.format}`),
        variant.data
      )
    )
  ])

  const filename = path.basename(file.name || 'upload')

  const insertMedia = db!.transaction(() => {
    const inserted = db!
      .query(
        `
      INSERT INTO media (owner_id, filename, mime_type, original_hash, size, width, height)
      VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(owner_id, original_hash) DO NOTHING
      RETURNING id
    `
      )
      .get(
        ownerId,
        filename,
        prepared.mimeType,
        digest,
        data.byteLength,
        prepared.width,
        prepared.height
      ) as { id: number } | undefined

    if (inserted) {
      for (const variant of prepared.variants) {
        db!
          .query(
            `
          INSERT INTO media_variants (media_id, hash, mime_type, format, size, width, height)
          VALUES (?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(hash) DO NOTHING
        `
          )
          .run(
            inserted.id,
            variant.hash,
            variant.mimeType,
            variant.format,
            variant.data.byteLength,
            variant.width,
            variant.height
          )
      }
    }

    if (inserted) return inserted.id

    return (
      db!
        .query(
          'SELECT id FROM media WHERE owner_id = ? AND original_hash = ?'
        )
        .get(ownerId, digest) as { id: number }
    ).id
  })

  return getMedia(Number(insertMedia()))
}

export async function deleteMedia(id: number): Promise<boolean> {
  const record = getMedia(id)

  if (!record) {
    return false
  }

  db!.query('DELETE FROM media WHERE id = ?').run(id)

  const stillReferenced = db!
    .query('SELECT 1 FROM media WHERE original_hash = ?')
    .get(record.originalHash)

  if (!stillReferenced) {
    const original = Bun.file(
      path.join(ORIGINALS_DIR, record.originalHash)
    )
    if (await original.exists()) await original.delete()
  }

  await Promise.all(
    record.variants.map(async (variant) => {
      const ref = db!
        .query('SELECT 1 FROM media_variants WHERE hash = ?')
        .get(variant.hash)

      if (!ref) {
        const file = Bun.file(
          path.join(VARIANTS_DIR, `${variant.hash}.${variant.format}`)
        )
        if (await file.exists()) await file.delete()
      }
    })
  )

  return true
}
