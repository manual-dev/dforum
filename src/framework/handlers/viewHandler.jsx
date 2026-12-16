import Document from '../../app/Document/index.jsx'
import { getContext } from '../http/requestContext.jsx'
import { renderToString } from '../jsx/index.jsx'

export default function viewHandler() {
  const { request, response, View, status, styles } = getContext()

  if (request.method !== 'GET') {
    response.writeHead(405, {
      Allow: 'GET',
      'Content-Type': 'text/plain; charset=utf-8'
    })

    response.end('Method not allowed')

    return
  }

  const page = View()

  response.writeHead(status, {
    'Content-Type': 'text/html; charset=utf-8'
  })

  response.end(renderToString(Document({ children: page, styles })))
}
