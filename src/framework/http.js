import { closeDatabase, openDatabase } from './database.js'
import { getLanguage, locales } from './i18n.js'
import { renderToString } from './jsx.js'
import { createLiveConnection } from './live.js'
import {
  createRoutes,
  formatPreloadLinks,
  matchRoute
} from './router.js'

import Document from '../app/views/@Root/index.jsx'
import { StatusCodes } from 'http-status-codes'
import { AsyncLocalStorage } from 'node:async_hooks'
import { createServer } from 'node:http'
import { WebSocket, WebSocketServer } from 'ws'

export { closeDatabase, openDatabase }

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

let publicFiles = new Map()
let activeRoutes = createRoutes({
  fileHandler,
  viewHandler,
  clientScript: ''
})

function fileHandler() {
  const { params, response } = getContext()
  const file = publicFiles.get(params.id)

  if (!file) {
    response.writeHead(StatusCodes.NOT_FOUND).end()

    return
  }

  response.writeHead(StatusCodes.OK, {
    'Cache-Control': 'public, max-age=31536000, immutable',
    'Content-Type': file.mimeType
  })

  response.end(file.content)
}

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

  response.setHeader('Vary', 'App-Navigation, Cookie')
  response.writeHead(response.statusCode || StatusCodes.OK, {
    'Content-Type': 'text/html; charset=utf-8'
  })

  response.end(
    renderToString(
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
  )
}

export function getRoute(requestUrl) {
  return matchRoute(activeRoutes, requestUrl)
}

export async function handleRequest(request, response) {
  try {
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
  const protocol = request.headers['x-forwarded-proto']
  const host =
    request.headers['x-forwarded-host'] ?? request.headers.host

  if (!protocol || !host) {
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
  files = new Map(),
  clientScript = ''
} = {}) {
  publicFiles = files
  activeRoutes = createRoutes({
    fileHandler,
    viewHandler,
    clientScript
  })

  const server = createServer(handleRequest)

  attachWebSockets(server)

  server.listen(3031, '127.0.0.1', () => {
    process.stdout.write('Node app is listening on 127.0.0.1:3031\n')
  })

  return server
}
