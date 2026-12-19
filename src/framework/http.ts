import { closeDatabase, openDatabase } from './database.ts'
import { getLanguage } from './i18n.ts'
import { createLiveConnection, publish } from './live.ts'
import { createRoutes, matchRoute } from './router.ts'
import { createStaticHandler } from './static-handler.ts'
import { viewHandler } from './view-handler.ts'

import { StatusCodes } from 'http-status-codes'
import { AsyncLocalStorage } from 'node:async_hooks'
import { createServer } from 'node:http'
import { WebSocket, WebSocketServer } from 'ws'

import type {
  AppBundle,
  CompiledRoute,
  HttpServerOptions,
  MatchedRoute,
  RequestContext,
  StaticHandler
} from './types.ts'
import type {
  IncomingMessage,
  Server,
  ServerResponse
} from 'node:http'

export { closeDatabase, openDatabase, publish }

export const requests = new AsyncLocalStorage<RequestContext>()

export function getContext(): RequestContext {
  const context = requests.getStore()

  if (!context) {
    throw new Error(
      'Request context is only available during a request.'
    )
  }

  return context
}

let serveStaticFile: StaticHandler | undefined
let activeRoutes: CompiledRoute[] = createRoutes({
  viewHandler,
  clientScript: ''
})

export function getRoute(
  requestUrl: string
): MatchedRoute | undefined {
  return matchRoute(activeRoutes, requestUrl)
}

export async function handleRequest(
  request: IncomingMessage,
  response: ServerResponse
): Promise<void> {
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

function getRequestOrigin(
  request: IncomingMessage
): string | undefined {
  const protocol = request.headers['x-forwarded-proto'] ?? 'http'
  const host =
    request.headers['x-forwarded-host'] ?? request.headers.host

  if (!host) {
    return undefined
  }

  return URL.parse(`${protocol}://${host}`)?.origin
}

function attachWebSockets(server: Server): void {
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

export function clearStaticCache(): void {
  serveStaticFile?.clear()
}

export function setRoutes(nextRoutes: CompiledRoute[]): void {
  activeRoutes = nextRoutes
}

export function buildActiveRoutes({
  appRoutes,
  Document,
  NotFound,
  clientScript = ''
}: AppBundle & { clientScript?: string }): CompiledRoute[] {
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
  appRoutes = {},
  Document,
  NotFound,
  port = 3030,
  host = '127.0.0.1'
}: HttpServerOptions = {}): Server {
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
