import Document from '../../app/Document/index.jsx'
import { getContext } from '../http/requestContext.jsx'
import { renderToString } from '../jsx/index.jsx'

export default function viewHandler() {
  const {
    request,
    response,
    View,
    scripts: viewScripts,
    styles: viewStyles
  } = getContext()

  if (request.method !== 'GET') {
    response.writeHead(405, {
      Allow: 'GET',
      'Content-Type': 'text/plain; charset=utf-8'
    })

    response.end('Method not allowed')

    return
  }

  const page = View()
  const scripts = [...Document.scripts, ...viewScripts]
  const styles = [...Document.stylesheets, ...viewStyles]

  response.writeHead(response.statusCode || 200, {
    'Content-Type': 'text/html; charset=utf-8'
  })

  response.end(
    renderToString(Document({ children: page, scripts, styles }))
  )
}
