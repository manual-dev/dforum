import routes from '../../app/router.js'
import renderPage from '../document/renderPage.js'
import createRouter from '../routing/createRouter.js'
import { createServer } from 'node:http'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const appDirectory = fileURLToPath(
  new URL('../../app/', import.meta.url)
)

const Document = (await import('../../app/Document/index.jsx'))
  .default

const router = createRouter(routes)
const viewNames = new Set([...Object.values(routes), 'NotFound'])
const views = Object.fromEntries(
  await Promise.all(
    [...viewNames].map(async (viewName) => {
      const viewDirectory = resolve(
        appDirectory,
        'Document',
        viewName
      )

      const jsxPath = resolve(viewDirectory, 'index.jsx')
      const view = (await import(jsxPath)).default

      return [viewName, view]
    })
  )
)

export default createServer((request, response) => {
  if (request.method !== 'GET') {
    response.writeHead(405, {
      Allow: 'GET',
      'Content-Type': 'text/plain; charset=utf-8'
    })

    response.end('Method not allowed')

    return
  }

  const page = renderPage({
    url: new URL(request.url ?? '/', 'http://localhost'),
    router,
    Document,
    views
  })

  response.writeHead(page.status, {
    'Content-Type': 'text/html; charset=utf-8'
  })

  response.end(page.html)
})
