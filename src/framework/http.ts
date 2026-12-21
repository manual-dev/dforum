import { requests } from './context.ts'
import { closeDatabase, openDatabase } from './database.ts'
import { getLanguage } from './i18n.ts'
import { createLiveConnection, publish } from './live.ts'
import { getRoute } from './router.ts'
import { MAX_UPLOAD_BYTES, VARIANTS_DIR } from './media.ts'

import { StatusCodes } from 'http-status-codes'

import type {
  HttpServerOptions,
  RequestContext,
  WebSocketData
} from './types.ts'
import type { Server } from 'bun'

export { closeDatabase, openDatabase, publish }
export { getRoute }
export { getContext, requests } from './context.ts'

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

function upgradeLiveSocket(
  request: Request,
  server: Server<WebSocketData>
): Response | undefined {
  const origin = request.headers.get('origin')

  if (
    !origin ||
    URL.parse(origin)?.host !== request.headers.get('host')
  ) {
    return new Response('Forbidden', {
      status: StatusCodes.FORBIDDEN
    })
  }

  if (server.upgrade(request, { data: {} })) {
    return
  }

  return new Response('WebSocket upgrade failed', {
    status: StatusCodes.BAD_REQUEST
  })
}

export function startHttpServer({
  staticDir,
  port = 3030,
  host = '127.0.0.1'
}: HttpServerOptions = {}): Server<WebSocketData> {
  const server = Bun.serve<WebSocketData>({
    hostname: host,
    port,
    maxRequestBodySize: MAX_UPLOAD_BYTES * 10 + 65_536,
    routes: {
      ...(staticDir ? { '/static/*': { dir: staticDir } } : {}),
      '/media/variants/*': { dir: VARIANTS_DIR }
    },
    fetch(request, bunServer) {
      if (
        request.headers.get('upgrade')?.toLowerCase() === 'websocket'
      ) {
        return upgradeLiveSocket(request, bunServer)
      }

      return handleRequest(request)
    },
    websocket: {
      maxPayloadLength: 8192,
      open(webSocket) {
        webSocket.data.connection = createLiveConnection(
          (message) => {
            if (webSocket.readyState === 1) {
              webSocket.send(message)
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
