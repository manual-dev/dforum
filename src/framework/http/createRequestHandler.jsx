import createRouter from '../routing/createRouter.jsx'

const trailingSlashes = /\/+$/

export default function createRequestHandler({ handlers }) {
  const router = createRouter(handlers)

  return function handleRequest(request, response) {
    try {
      const url = new URL(request.url ?? '/', 'http://localhost')

      url.pathname = url.pathname.replace(trailingSlashes, '') || '/'

      const handler = router(url)

      if (!handler) {
        throw new Error(`No request handler for ${url.pathname}`)
      }

      handler(request, response, url)
    } catch {
      response.writeHead(500, {
        'Content-Type': 'text/plain; charset=utf-8'
      })

      response.end('Internal server error')
    }
  }
}
