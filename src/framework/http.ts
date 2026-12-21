import { closeDatabase, openDatabase } from './database.ts'
import { getLanguage } from './i18n.ts'
import { createLiveConnection, publish } from './live.ts'
import { createRoutes, matchRoute } from './router.ts'
import { viewHandler } from './view-handler.ts'

import { StatusCodes } from 'http-status-codes'
import { AsyncLocalStorage } from 'node:async_hooks'

import type {
  AppBundle,
  CompiledRoute,
  HttpServerOptions,
  MatchedRoute,
  RequestContext,
  WebSocketData
} from './types.ts'
import type { Server } from 'bun'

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

let activeRoutes: CompiledRoute[] = createRoutes({
  viewHandler,
  clientScript: ''
})

export function getRoute(
  requestUrl: string
): MatchedRoute | undefined {
  return matchRoute(activeRoutes, requestUrl)
}

function getRequestOrigin(request: Request): string | undefined {
  const protocol = request.headers.get('x-forwarded-proto')
  const host =
    request.headers.get('x-forwarded-host') ??
    request.headers.get('host')

  if (host) {
    return URL.parse(`${protocol ?? 'http'}://${host}`)?.origin
  }

  return URL.parse(request.url)?.origin
}

export async function handleRequest(
  request: Request
): Promise<Response> {
  try {
    const url = new URL(request.url)

    const route = getRoute(`${url.pathname}${url.search}`)
    const language = getLanguage(request.headers.get('cookie') ?? '')

    if (!route) {
      throw new Error(`No request handler for ${request.url}`)
    }

    const headers = new Headers({
      'Content-Language': language.locale
    })
    const context: RequestContext = {
      request,
      statusCode: 0,
      headers,
      ...language,
      ...route
    }

    context.response = context

    return await requests.run(context, () => route.handler())
  } catch (error) {
    console.error(error)

    return new Response('Internal server error', {
      status: StatusCodes.INTERNAL_SERVER_ERROR,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' }
    })
  }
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
}: HttpServerOptions = {}): Server<WebSocketData> {
  activeRoutes = buildActiveRoutes({
    appRoutes,
    Document,
    NotFound,
    clientScript
  })

  const server = Bun.serve<WebSocketData>({
    hostname: host,
    port,
    routes: {
      ...(staticDir ? { '/static/*': { dir: staticDir } } : {}),
      '/_live': (request, bunServer) => {
        const origin = request.headers.get('origin')

        if (!origin || origin !== getRequestOrigin(request)) {
          return new Response('Forbidden', {
            status: StatusCodes.FORBIDDEN
          })
        }

        const upgraded = bunServer.upgrade(request, { data: {} })

        if (upgraded) {
          return new Response(null)
        }

        return new Response('WebSocket upgrade failed', {
          status: StatusCodes.BAD_REQUEST
        })
      }
    },
    fetch: handleRequest,
    websocket: {
      maxPayloadLength: 8192,
      open(webSocket) {
        const connectionSocket = webSocket

        connectionSocket.data.connection = createLiveConnection(
          (message) => {
            if (connectionSocket.readyState === 1) {
              connectionSocket.send(message)
            }
          }
        )
      },
      message(webSocket, data) {
        if (typeof data !== 'string') {
          webSocket.close(1003)

          return
        }

        webSocket.data.connection?.update(data)
      },
      close(webSocket) {
        webSocket.data.connection?.close()
      }
    }
  })

  process.stdout.write(
    `Bun app is listening on http://${host}:${server.port}\n`
  )

  return server
}
