import createRouter from '../routing/createRouter.jsx'

export default function createRequestHandler({ handlers }) {
  const router = createRouter(handlers)

  return function handleRequest(request, response) {
    try {
      const handler = router(request.url ?? '/')

      if (!handler) {
        throw new Error(`No request handler for ${request.url}`)
      }

      handler(request, response)
    } catch {
      response.writeHead(500, {
        'Content-Type': 'text/plain; charset=utf-8'
      })

      response.end('Internal server error')
    }
  }
}
