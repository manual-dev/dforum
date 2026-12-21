import { StatusCodes } from 'http-status-codes'
import { existsSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'

import type { StaticFileEntry, StaticHandler } from './types.ts'

const zstdPattern = /\bzstd\b/iu

function makeEtag(size: number, mtimeMs: number): string {
  return `W/"${size.toString(16)}-${Math.trunc(mtimeMs).toString(16)}"`
}

function loadEntry(filePath: string): StaticFileEntry | null {
  if (!existsSync(filePath)) {
    return null
  }

  const stats = statSync(filePath)

  if (!stats.isFile()) {
    return null
  }

  const zstdPath = `${filePath}.zst`
  const hasZstd = existsSync(zstdPath)
  const zstdStats = hasZstd ? statSync(zstdPath) : null
  const hasMap =
    (filePath.endsWith('.js') || filePath.endsWith('.css')) &&
    existsSync(`${filePath}.map`)

  return {
    content: readFileSync(filePath),
    etag: makeEtag(stats.size, stats.mtimeMs),
    zstdContent: hasZstd ? readFileSync(zstdPath) : null,
    zstdEtag: zstdStats
      ? makeEtag(zstdStats.size, zstdStats.mtimeMs)
      : null,
    mimeType: Bun.file(filePath).type || 'application/octet-stream',
    mapHeader: hasMap ? `${path.basename(filePath)}.map` : null
  }
}

export function createStaticHandler(
  staticDir: string
): StaticHandler {
  const root = path.resolve(staticDir)
  const cache = new Map<string, StaticFileEntry | null>()

  function serveStaticFile(
    request: Request,
    targetPath: string
  ): Response | null {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response(null, {
        status: StatusCodes.METHOD_NOT_ALLOWED,
        headers: { Allow: 'GET, HEAD' }
      })
    }

    const pathname = decodeURIComponent(targetPath)
    const filePath = path.resolve(root, `.${pathname}`)

    if (!filePath.startsWith(`${root}${path.sep}`)) {
      return null
    }

    let entry = cache.get(filePath)

    if (entry === undefined) {
      entry = loadEntry(filePath)
      cache.set(filePath, entry)
    }

    if (!entry) {
      return null
    }

    const useZstd =
      Boolean(entry.zstdContent) &&
      zstdPattern.test(request.headers.get('accept-encoding') ?? '')
    const body = useZstd ? entry.zstdContent! : entry.content
    const etag = useZstd ? entry.zstdEtag! : entry.etag
    const headers: Record<string, string> = {
      'Cache-Control': 'public, max-age=31536000, immutable',
      'Content-Type': entry.mimeType,
      'Content-Length': String(body.byteLength),
      'ETag': etag,
      'Vary': 'Accept-Encoding',
      ...(useZstd ? { 'Content-Encoding': 'zstd' } : {}),
      ...(entry.mapHeader ? { SourceMap: entry.mapHeader } : {})
    }

    if (request.headers.get('if-none-match') === etag) {
      return new Response(null, {
        status: StatusCodes.NOT_MODIFIED,
        headers
      })
    }

    return new Response(
      request.method === 'HEAD' ? null : (body as BodyInit),
      { status: StatusCodes.OK, headers }
    )
  }

  serveStaticFile.clear = () => cache.clear()

  return serveStaticFile
}
