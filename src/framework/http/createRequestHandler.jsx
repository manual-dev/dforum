export default function createRequestHandler({ handlers }) {
  return function handleRequest(request, response) {
    for (const handler of handlers) {
      if (handler(request, response)) {
        return
      }
    }

    response.writeHead(404, {
      'Content-Type': 'text/plain; charset=utf-8'
    })

    response.end('not found')
  }
}
