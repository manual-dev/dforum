import { renderToString } from '../jsx/render.jsx'

export default function createViewHandler({
  router,
  Document,
  NotFound
}) {
  return function handleView(request, response) {
    if (request.method !== 'GET') {
      return false
    }

    const url = new URL(request.url ?? '/', 'http://localhost')
    const route = router(url)
    const Component = route?.page ?? NotFound
    const page = Component({ url, route })

    response.writeHead(route ? 200 : 404, {
      'Content-Type': 'text/html; charset=utf-8'
    })

    response.end(renderToString(Document({ children: page })))

    return true
  }
}
