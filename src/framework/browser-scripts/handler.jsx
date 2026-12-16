import { getBrowserScript } from './registry.js'

import {
  CACHE_CONTROL,
  getContext,
  HTTP_HEADER,
  HTTP_STATUS,
  MIME_TYPE
} from '../http/index.jsx'

export default function browserScriptHandler() {
  const { response, params } = getContext()
  const browserScript = getBrowserScript(params.id)

  if (!browserScript) {
    response.writeHead(HTTP_STATUS.NOT_FOUND, {
      [HTTP_HEADER.CONTENT_TYPE]: MIME_TYPE.PLAIN_TEXT
    })

    response.end('browser script not found')

    return
  }

  response.writeHead(HTTP_STATUS.OK, {
    [HTTP_HEADER.CACHE_CONTROL]: CACHE_CONTROL.PUBLIC_IMMUTABLE,
    [HTTP_HEADER.CONTENT_TYPE]: MIME_TYPE.JAVASCRIPT
  })

  response.end(browserScript.content)
}
