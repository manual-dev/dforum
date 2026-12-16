import { getContext } from '../http/requestContext.jsx'
import { getScript } from '../scripts/index.jsx'

export default function scriptHandler() {
  const { response, params } = getContext()
  const script = getScript(params.id)

  if (!script) {
    response.writeHead(404, {
      'Content-Type': 'text/plain; charset=utf-8'
    })

    response.end('script not found')

    return
  }

  response.writeHead(200, {
    'Cache-Control': 'public, max-age=31536000, immutable',
    'Content-Type': 'text/javascript; charset=utf-8'
  })

  response.end(script.content)
}
