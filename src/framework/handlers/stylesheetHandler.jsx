import { getContext } from '../http/requestContext.jsx'
import { stylesheets } from '../nodeLoader.js'

const stylesheetById = new Map(
  [...stylesheets.values()]
    .filter(Boolean)
    .map((stylesheet) => [stylesheet.id, stylesheet])
)

export default function stylesheetHandler() {
  const { response, params } = getContext()
  const stylesheet = stylesheetById.get(params.id)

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
