import renderPage from './renderPage.js'

import { createServer } from 'node:http'

export default createServer(async (request, response) => {
  if (request.method !== 'GET') {
    response.writeHead(405, {
      Allow: 'GET',
      'Content-Type': 'text/plain; charset=utf-8'
    })

    response.end('Method not allowed')

    return
  }

  const pathname = new URL(request.url ?? '/', 'http://localhost')
    .pathname

  try {
    const { status, html } = await renderPage(pathname)

    response.writeHead(status, {
      'Content-Type': 'text/html; charset=utf-8'
    })

    response.end(html)
  } catch {
    response.writeHead(500, {
      'Content-Type': 'text/plain; charset=utf-8'
    })

    response.end('Internal server error')
  }
})
