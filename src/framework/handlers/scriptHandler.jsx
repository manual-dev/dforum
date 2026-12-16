import {
  getContext,
  CACHE_CONTROL,
  HTTP_HEADER,
  HTTP_STATUS,
  MIME_TYPE
} from '../http/index.jsx'
import { getScript } from '../scripts/index.jsx'

export default function scriptHandler() {
  const { response, params } = getContext()
  const script = getScript(params.id)

  if (!script) {
    response.writeHead(HTTP_STATUS.NOT_FOUND, {
      [HTTP_HEADER.CONTENT_TYPE]: MIME_TYPE.PLAIN_TEXT
    })

    response.end('script not found')

    return
  }

  response.writeHead(HTTP_STATUS.OK, {
    [HTTP_HEADER.CACHE_CONTROL]: CACHE_CONTROL.PUBLIC_IMMUTABLE,
    [HTTP_HEADER.CONTENT_TYPE]: MIME_TYPE.JAVASCRIPT
  })

  response.end(script.content)
}
