import { closeDatabase, openDatabase } from './database.js'
import { getLanguage } from './i18n.js'
import { createLiveConnection, publish } from './live.js'
import { createRoutes, matchRoute } from './router.js'
import { createStaticHandler } from './static-handler.js'
import { viewHandler } from './view-handler.js'

import { StatusCodes } from 'http-status-codes'
import { AsyncLocalStorage } from 'node:async_hooks'
import { createServer } from 'node:http'
import { WebSocket, WebSocketServer } from 'ws'

export { closeDatabase, openDatabase, publish }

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

export function clearStaticCache() {
  serveStaticFile?.clear()
}

export function setRoutes(nextRoutes) {
  activeRoutes = nextRoutes
}

export function buildActiveRoutes({
  appRoutes,
  Document,
  NotFound,
  clientScript = ''
}) {
  return createRoutes({
    appRoutes,
    Document,
    NotFound,
    viewHandler,
    clientScript
  })
}

export function startHttpServer({
  staticDir,
  clientScript = '',
  appRoutes,
  Document,
  NotFound,
  port = 3030,
  host = '127.0.0.1'
} = {}) {
  serveStaticFile = staticDir
    ? createStaticHandler(staticDir)
    : undefined

  activeRoutes = buildActiveRoutes({
    appRoutes,
    Document,
    NotFound,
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
