import { getContext } from './http.ts'
import { locales } from './i18n.ts'
import { renderToString } from './jsx.ts'
import { formatPreloadLinks } from './router.ts'

import { StatusCodes } from 'http-status-codes'
import {
  constants as zlibConstants,
  zstdCompressSync
} from 'node:zlib'

const zstdPattern = /\bzstd\b/iu
const dynamicZstdOptions = {
  params: { [zlibConstants.ZSTD_c_compressionLevel]: 3 }
}

export function viewHandler(): void {
  const context = getContext()
  const { request, response, View, Document, manifest } = context

  if (!View || !Document || !manifest) {
    throw new Error('Route is missing view metadata.')
  }

  if (request.method !== 'GET') {
    response.writeHead(StatusCodes.METHOD_NOT_ALLOWED, {
      'Allow': 'GET',
      'Content-Type': 'text/plain; charset=utf-8'
    })

    response.end('Method not allowed')

    return
  }

  const appNavigation = request.headers['app-navigation'] === '1'
  const initialAssets = appNavigation
    ? manifest.viewAssets
    : manifest.fullAssets

  context.subscriptions = new Set()
  context.apiScope = View.apiScope
  context.browserScripts = new Set(manifest.baseScripts)
  context.pageStylesheets = new Set(manifest.baseStylesheets)
  context.preloadAssets = new Map(initialAssets)

  const page = View()

  if (!appNavigation) {
    const hasDynamicAssets =
      context.pageStylesheets.size !==
        manifest.baseStylesheets.length ||
      context.browserScripts.size !== manifest.baseScripts.length ||
      context.preloadAssets.size !== manifest.fullAssets.size
    const preloads = hasDynamicAssets
      ? formatPreloadLinks(
          new Set([
            ...(manifest.rootStylesheet
              ? [manifest.rootStylesheet]
              : []),
            ...context.pageStylesheets
          ]),
          context.preloadAssets,
          context.browserScripts
        )
      : manifest.fullPreloads

    if (preloads.length) {
      response.writeEarlyHints({ link: preloads })
    }
  }

  const html = renderToString(
    Document({
      children: page,
      browserScripts: [...context.browserScripts],
      rootStylesheet: manifest.rootStylesheet,
      pageStylesheets: [...context.pageStylesheets],
      locale: context.locale,
      locales,
      liveTopics: context.subscriptions
    })
  )

  const useZstd = zstdPattern.test(
    request.headers['accept-encoding'] ?? ''
  )

  const body = useZstd
    ? zstdCompressSync(html, dynamicZstdOptions)
    : Buffer.from(html)

  response.setHeader(
    'Vary',
    'App-Navigation, Cookie, Accept-Encoding'
  )

  response.writeHead(response.statusCode || StatusCodes.OK, {
    'Content-Type': 'text/html; charset=utf-8',
    'Content-Length': body.length,
    ...(useZstd ? { 'Content-Encoding': 'zstd' } : {})
  })

  response.end(body)
}
