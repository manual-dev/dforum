import {
  getContext,
  CACHE_CONTROL,
  HTTP_HEADER,
  HTTP_STATUS,
  MIME_TYPE
} from '../http/index.jsx'
import { getStylesheet } from '../stylesheets/index.jsx'

export default function stylesheetHandler() {
  const { response, params } = getContext()
  const stylesheet = getStylesheet(params.id)

  if (!stylesheet) {
    response.writeHead(HTTP_STATUS.NOT_FOUND, {
      [HTTP_HEADER.CONTENT_TYPE]: MIME_TYPE.PLAIN_TEXT
    })

    response.end('stylesheet not found')

    return
  }

  response.writeHead(HTTP_STATUS.OK, {
    [HTTP_HEADER.CACHE_CONTROL]: CACHE_CONTROL.PUBLIC_IMMUTABLE,
    [HTTP_HEADER.CONTENT_TYPE]: MIME_TYPE.CSS
  })

  response.end(stylesheet.content)
}
