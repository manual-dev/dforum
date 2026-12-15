import renderPage from './renderPage.js'
import createRouter from './routing/createRouter.js'

import routes from '../app/router.js'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const appDirectory = fileURLToPath(
  new URL('../app/', import.meta.url)
)

const documentTemplate = await readFile(
  new URL('../app/Document/index.html', import.meta.url),
  'utf8'
)

const router = createRouter(routes)
const viewNames = new Set([...Object.values(routes), 'NotFound'])
const views = Object.fromEntries(
  await Promise.all(
    [...viewNames].map(async (viewName) => [
      viewName,
      await readFile(
        resolve(appDirectory, 'Document', viewName, 'index.html'),
        'utf8'
      )
    ])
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
    documentTemplate,
    views
  })

  response.writeHead(page.status, {
    'Content-Type': 'text/html; charset=utf-8'
  })

  response.end(page.html)
})
