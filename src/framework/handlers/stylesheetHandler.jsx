import { getContext } from '../http/requestContext.jsx'
import { getStylesheet } from '../stylesheets/index.jsx'

export default function stylesheetHandler() {
  const { response, params } = getContext()
  const stylesheet = getStylesheet(params.id)

  if (!stylesheet) {
    response.writeHead(404, {
      'Content-Type': 'text/plain; charset=utf-8'
    })

    response.end('stylesheet not found')

    return
  }

  response.writeHead(200, {
    'Cache-Control': 'public, max-age=31536000, immutable',
    'Content-Type': 'text/css; charset=utf-8'
  })

  response.end(stylesheet.content)
}
