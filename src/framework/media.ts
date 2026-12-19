import { db, sql } from '#database'

import { hash } from 'node:crypto'
import { mkdir, unlink, writeFile } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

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
  'image/webp',
  'image/avif'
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
  data: Buffer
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

async function ensureDirectories(): Promise<void> {
  await Promise.all([
    mkdir(ORIGINALS_DIR, { recursive: true }),
    mkdir(VARIANTS_DIR, { recursive: true })
  ])
}

async function writeContentAddressed(
  filePath: string,
  data: Buffer
): Promise<void> {
  try {
    await writeFile(filePath, data, { flag: 'wx' })
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') {
      throw error
    }
  }
}

async function prepareImage(data: Buffer): Promise<PreparedImage | undefined> {
  const image = sharp(data, { limitInputPixels: MAX_INPUT_PIXELS })
  const metadata = await image.metadata().catch(() => undefined)
  const mimeType = metadata?.mediaType

  if (
    !metadata ||
    !mimeType ||
    !ALLOWED_FORMATS.has(mimeType) ||
    (metadata.pages ?? 1) !== 1
  ) {
    return undefined
  }

  const pixels = await image
    .autoOrient()
    .resize({
      width: MAX_EDGE,
      height: MAX_EDGE,
      fit: 'inside',
      withoutEnlargement: true
    })
    .raw()
    .toBuffer({ resolveWithObject: true })

  const widths = RESPONSIVE_WIDTHS.filter(
    (width) => width < pixels.info.width
  )

  widths.push(pixels.info.width)

  const variants = await Promise.all(
    widths.map(async (width): Promise<PreparedVariant> => {
      const output = await sharp(pixels.data, { raw: pixels.info })
        .resize({ width })
        .avif({ quality: 55, effort: 2 })
        .toBuffer({ resolveWithObject: true })

      return {
        data: output.data,
        hash: hash('sha256', output.data),
        mimeType: 'image/avif',
        format: 'avif',
        width: output.info.width,
        height: output.info.height
      }
    })
  )

  return {
    mimeType,
    width: metadata.autoOrient.width,
    height: metadata.autoOrient.height,
    variants
  }
}

function mapMediaRow(row: Record<string, unknown>): MediaRecord {
  const id = Number(row.id)
  const variantRows = sql!.all`
    SELECT id, hash, mime_type, format, size, width, height
    FROM media_variants
    WHERE media_id = ${id}
    ORDER BY width ASC
  ` as Record<string, unknown>[]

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
      url: `/media/${variant.hash}.${variant.format}`
    }))
  }
}

export function getMedia(id: number): MediaRecord | undefined {
  const row = sql!.get`
    SELECT id, owner_id, filename, mime_type, original_hash, size, width, height, created_at
    FROM media
    WHERE id = ${id}
  ` as Record<string, unknown> | undefined

  return row ? mapMediaRow(row) : undefined
}

export function listMedia(ownerId?: number): MediaRecord[] {
  const rows = (
    ownerId === undefined
      ? sql!.all`
          SELECT id, owner_id, filename, mime_type, original_hash, size, width, height, created_at
          FROM media
          ORDER BY id DESC
        `
      : sql!.all`
          SELECT id, owner_id, filename, mime_type, original_hash, size, width, height, created_at
          FROM media
          WHERE owner_id = ${ownerId}
          ORDER BY id DESC
        `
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

  const data = Buffer.from(await file.arrayBuffer())
  const digest = hash('sha256', data)
  const existing = sql!.get`
    SELECT id FROM media WHERE owner_id = ${ownerId} AND original_hash = ${digest}
  ` as { id: number } | undefined

  if (existing) {
    return getMedia(Number(existing.id))
  }

  const prepared = await prepareImage(data)

  if (!prepared) {
    return undefined
  }

  await ensureDirectories()
  await Promise.all([
    writeContentAddressed(path.join(ORIGINALS_DIR, digest), data),
    ...prepared.variants.map((variant) =>
      writeContentAddressed(
        path.join(VARIANTS_DIR, `${variant.hash}.${variant.format}`),
        variant.data
      )
    )
  ])

  const filename = path.basename(file.name || 'upload')

  db!.exec('SAVEPOINT save_media')

  try {
    const inserted = sql!.get`
      INSERT INTO media (owner_id, filename, mime_type, original_hash, size, width, height)
      VALUES (${ownerId}, ${filename}, ${prepared.mimeType}, ${digest}, ${data.length}, ${prepared.width}, ${prepared.height})
      ON CONFLICT(owner_id, original_hash) DO NOTHING
      RETURNING id
    ` as { id: number } | undefined

    if (inserted) {
      for (const variant of prepared.variants) {
        void sql!.run`
          INSERT INTO media_variants (media_id, hash, mime_type, format, size, width, height)
          VALUES (${inserted.id}, ${variant.hash}, ${variant.mimeType}, ${variant.format}, ${variant.data.length}, ${variant.width}, ${variant.height})
          ON CONFLICT(hash) DO NOTHING
        `
      }
    }

    db!.exec('RELEASE save_media')

    if (inserted) {
      return getMedia(Number(inserted.id))
    }

    const row = sql!.get`
      SELECT id FROM media WHERE owner_id = ${ownerId} AND original_hash = ${digest}
    ` as { id: number }

    return getMedia(Number(row.id))
  } catch (error) {
    db!.exec('ROLLBACK TO save_media; RELEASE save_media')
    throw error
  }
}

export async function deleteMedia(id: number): Promise<boolean> {
  const record = getMedia(id)

  if (!record) {
    return false
  }

  void sql!.run`DELETE FROM media WHERE id = ${id}`

  const stillReferenced = sql!.get`
    SELECT 1 FROM media WHERE original_hash = ${record.originalHash}
  `

  if (!stillReferenced) {
    await unlink(path.join(ORIGINALS_DIR, record.originalHash)).catch(
      () => {}
    )
  }

  await Promise.all(
    record.variants.map(async (variant) => {
      const ref = sql!.get`
        SELECT 1 FROM media_variants WHERE hash = ${variant.hash}
      `

      if (!ref) {
        await unlink(
          path.join(VARIANTS_DIR, `${variant.hash}.${variant.format}`)
        ).catch(() => {})
      }
    })
  )

  return true
}
