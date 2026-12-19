import { closeDatabase, openDatabase } from './database.js'
import { getLanguage, locales } from './i18n.js'
import { renderToString } from './jsx.js'
import { createLiveConnection } from './live.js'
import {
  createRoutes,
  formatPreloadLinks,
  matchRoute
} from './router.js'
import { createStaticHandler } from './static.js'

import Document from '../app/views/@Root/index.jsx'
import { StatusCodes } from 'http-status-codes'
import { AsyncLocalStorage } from 'node:async_hooks'
import { createServer } from 'node:http'
import { constants as zlibConstants, zstdCompressSync } from 'node:zlib'
import { WebSocket, WebSocketServer } from 'ws'

export { closeDatabase, openDatabase }

const zstdPattern = /\bzstd\b/iu
const dynamicZstdOptions = {
  params: { [zlibConstants.ZSTD_c_compressionLevel]: 3 }
}

export const requests = new AsyncLocalStorage()

export function getContext() {
  const context = requests.getStore()

  if (!context) {
    throw new Error(
      'Request context is only available during a request.'
    )
  }

  return context
}

let serveStaticFile
let activeRoutes = createRoutes({
  viewHandler,
  clientScript: ''
})

function viewHandler() {
  const context = getContext()
  const { request, response, View, manifest } = context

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
  const useZstd = zstdPattern.test(request.headers['accept-encoding'] ?? '')
  const body = useZstd
    ? zstdCompressSync(html, dynamicZstdOptions)
    : Buffer.from(html)

  response.setHeader('Vary', 'App-Navigation, Cookie, Accept-Encoding')
  response.writeHead(response.statusCode || StatusCodes.OK, {
    'Content-Type': 'text/html; charset=utf-8',
    'Content-Length': body.length,
    ...(useZstd ? { 'Content-Encoding': 'zstd' } : {})
  })
  response.end(body)
}

export function getRoute(requestUrl) {
  return matchRoute(activeRoutes, requestUrl)
}

export async function handleRequest(request, response) {
  try {
    if (serveStaticFile && request.url?.startsWith('/static/')) {
      serveStaticFile(
        request,
        response,
        () => {
          response.writeHead(StatusCodes.NOT_FOUND).end()
        },
        request.url.slice('/static'.length)
      )

      return
    }

    const route = getRoute(request.url ?? '/')
    const language = getLanguage(request.headers.cookie)

    if (!route) {
      throw new Error(`No request handler for ${request.url}`)
    }

    response.setHeader('Content-Language', language.locale)

    await requests.run(
      { request, response, ...language, ...route },
      () => route.handler()
    )
  } catch {
    response.writeHead(StatusCodes.INTERNAL_SERVER_ERROR, {
      'Content-Type': 'text/plain; charset=utf-8'
    })

    response.end('Internal server error')
  }
}

function getRequestOrigin(request) {
  const protocol = request.headers['x-forwarded-proto'] ?? 'http'
  const host =
    request.headers['x-forwarded-host'] ?? request.headers.host

  if (!host) {
    return undefined
  }

  return URL.parse(`${protocol}://${host}`)?.origin
}

function attachWebSockets(server) {
  const sockets = new WebSocketServer({
    noServer: true,
    maxPayload: 8192
  })

  server.on('upgrade', (request, socket, head) => {
    const origin = request.headers.origin

    if (
      request.url !== '/_live' ||
      !origin ||
      origin !== getRequestOrigin(request)
    ) {
      socket.destroy()

      return
    }

    sockets.handleUpgrade(request, socket, head, (webSocket) => {
      const connection = createLiveConnection((message) => {
        if (webSocket.readyState === WebSocket.OPEN) {
          webSocket.send(message)
        }
      })

      webSocket.on('message', (data, binary) => {
        if (binary) {
          webSocket.close(1003)

          return
        }

        connection.update(data.toString())
      })

      webSocket.once('close', () => connection.close())
      webSocket.on('error', (error) => process.emitWarning(error))
    })
  })

  server.once('close', () => sockets.close())
}

export function startHttpServer({
  staticDir,
  clientScript = '',
  port = 3030,
  host = '127.0.0.1'
} = {}) {
  serveStaticFile = staticDir
    ? createStaticHandler(staticDir)
    : undefined

  activeRoutes = createRoutes({
    viewHandler,
    clientScript
  })

  const server = createServer(handleRequest)

  attachWebSockets(server)

  server.listen(port, host, () => {
    process.stdout.write(
      `Node app is listening on http://${host}:${port}\n`
    )
  })

  return server
}
