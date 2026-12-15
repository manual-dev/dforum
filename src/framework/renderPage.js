import routes from '../app/router.js'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const appDirectory = fileURLToPath(
  new URL('../app/', import.meta.url)
)

const documentPath = new URL(
  '../app/Document/index.html',
  import.meta.url
)
const documentTemplate = await readFile(documentPath, 'utf8')

export default async function renderPage(pathname) {
  const hasRoute = Object.hasOwn(routes, pathname)
  const viewName = routes[pathname] ?? 'NotFound'
  const viewPath = resolve(
    appDirectory,
    'Document',
    viewName,
    'index.html'
  )

  const viewHTML = await readFile(viewPath, 'utf8')

  return {
    status: hasRoute ? 200 : 404,
    html: documentTemplate.replace('<!-- view -->', viewHTML)
  }
}
