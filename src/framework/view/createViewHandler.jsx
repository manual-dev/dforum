import Document from '../../app/Document/index.jsx'
import NotFound from '../../app/Document/NotFound/index.jsx'
import appRoutes from '../../app/routes.jsx'
import { renderToString } from '../jsx/render.jsx'
import { stylesheets } from '../nodeLoader.js'
import createRouter from '../routing/createRouter.jsx'

const router = createRouter(appRoutes)
const documentStylesheet = new URL(
  '../../app/Document/style.css',
  import.meta.url
).href

function stylesheetFor(view) {
  const source = new URL(
    `../../app/Document/${view.name}/style.css`,
    import.meta.url
  ).href

  return stylesheets.get(source)?.href
}

export default function handleView(request, response) {
  if (request.method !== 'GET') {
    response.writeHead(405, {
      Allow: 'GET',
      'Content-Type': 'text/plain; charset=utf-8'
    })

    response.end('Method not allowed')

    return
  }

  const View = router(request.url ?? '/')
  const page = (View ?? NotFound)({ request })
  const styles = [
    stylesheets.get(documentStylesheet)?.href,
    stylesheetFor(View ?? NotFound)
  ].filter(Boolean)

  response.writeHead(View ? 200 : 404, {
    'Content-Type': 'text/html; charset=utf-8'
  })

  response.end(renderToString(Document({ children: page, styles })))
}
