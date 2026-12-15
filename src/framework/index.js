import routes from '../app/router.js'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { resolve } from 'node:path'

const appDirectory = new URL('../app/', import.meta.url)
const documentPath = new URL(
  '../app/Document/index.html',
  import.meta.url
)
const documentTemplate = await readFile(documentPath, 'utf8')
const port = process.env.PORT ?? 3030

if (!Number.isInteger(port) || port < 0 || port > 65535) {
  throw new RangeError('PORT must be an integer from 0 to 65535')
}

const server = createServer(async (request, response) => {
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
  const hasRoute = Object.hasOwn(routes, pathname)
  const view = routes[pathname]
  const viewName = view ?? 'NotFound'
  const status = hasRoute ? 200 : 404

  try {
    const viewPath = resolve(
      appDirectory.pathname,
      'Document',
      viewName,
      'index.html'
    )

    const viewHTML = await readFile(viewPath, 'utf8')
    const page = documentTemplate.replace('<!-- view -->', viewHTML)

    response.writeHead(status, {
      'Content-Type': 'text/html; charset=utf-8'
    })

    response.end(page)
  } catch {
    response.writeHead(500, {
      'Content-Type': 'text/plain; charset=utf-8'
    })

    response.end('Internal server error')
  }
})

server.listen(port, '127.0.0.1', () => {
  const address = server.address()

  if (address && typeof address !== 'string') {
    process.stdout.write(
      `dforum is running at http://127.0.0.1:${address.port}\n`
    )
  }
})
