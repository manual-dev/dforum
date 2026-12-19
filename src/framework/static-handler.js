import { StatusCodes } from 'http-status-codes'
import { contentType } from 'mime-types'
import { existsSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'

const zstdPattern = /\bzstd\b/iu

function acceptsZstd(header = '') {
  return zstdPattern.test(header)
}

function makeEtag(stats) {
  return `W/"${stats.size.toString(16)}-${Math.trunc(stats.mtimeMs).toString(16)}"`
}

function loadEntry(filePath) {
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
    etag: makeEtag(stats),
    zstdContent: hasZstd ? readFileSync(zstdPath) : null,
    zstdEtag: zstdStats ? makeEtag(zstdStats) : null,
    mimeType:
      contentType(path.extname(filePath)) ||
      'application/octet-stream',
    mapHeader: hasMap ? `${path.basename(filePath)}.map` : null
  }
}

export function createStaticHandler(staticDir) {
  const root = path.resolve(staticDir)
  const cache = new Map()

  function serveStaticFile(
    request,
    response,
    onNotFound,
    targetUrl = request.url
  ) {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      response
        .writeHead(StatusCodes.METHOD_NOT_ALLOWED, {
          Allow: 'GET, HEAD'
        })
        .end()

      return
    }

    const pathname = decodeURIComponent(
      new URL(targetUrl, 'http://localhost').pathname
    )

    const filePath = path.resolve(root, `.${pathname}`)

    if (!filePath.startsWith(`${root}${path.sep}`)) {
      onNotFound()

      return
    }

    let entry = cache.get(filePath)

    if (entry === undefined) {
      entry = loadEntry(filePath)
      cache.set(filePath, entry)
    }

    if (!entry) {
      onNotFound()

      return
    }

    const useZstd =
      Boolean(entry.zstdContent) &&
      acceptsZstd(request.headers['accept-encoding'])
    const body = useZstd ? entry.zstdContent : entry.content
    const etag = useZstd ? entry.zstdEtag : entry.etag

    const headers = {
      'Cache-Control': 'public, max-age=31536000, immutable',
      'Content-Type': entry.mimeType,
      'Content-Length': body.length,
      'ETag': etag,
      'Vary': 'Accept-Encoding',
      ...(useZstd ? { 'Content-Encoding': 'zstd' } : {}),
      ...(entry.mapHeader ? { SourceMap: entry.mapHeader } : {})
    }

    if (request.headers['if-none-match'] === etag) {
      response.writeHead(StatusCodes.NOT_MODIFIED, headers).end()

      return
    }

    response.writeHead(StatusCodes.OK, headers)
    response.end(request.method === 'HEAD' ? undefined : body)
  }

  serveStaticFile.clear = () => cache.clear()

  return serveStaticFile
}
