import { renderToString } from '../jsx/render.js'

export default function renderPage({ url, router, Document, views }) {
  const route = router(url)
  const viewName = route?.page ?? 'NotFound'
  const View = views[viewName]

  return {
    status: route ? 200 : 404,
    html: renderToString(Document({ children: View() }))
  }
}
