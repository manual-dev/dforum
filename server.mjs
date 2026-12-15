import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'

const page = await readFile(new URL('./index.html', import.meta.url))
const port = process.env.PORT ?? 3030

const server = createServer((request, response) => {
  const pathname = new URL(request.url ?? '/', 'http://localhost')
    .pathname

  if (request.method !== 'GET' || pathname !== '/') {
    response.writeHead(404, {
      'Content-Type': 'text/plain; charset=utf-8'
    })

    response.end('Not found')

    return
  }

  response.writeHead(200, {
    'Content-Type': 'text/html; charset=utf-8'
  })

  response.end(page)
})

server.listen(port, '127.0.0.1', () => {
  process.stdout.write(
    `dforum is running at http://127.0.0.1:${port}\n`
  )
})
