import { getContext } from '#http'
import { getFile } from './registry.js'

import {
  CACHE_CONTROL,
  HTTP_HEADER,
  HTTP_STATUS
} from '../../http/consts.jsx'

export default function fileHandler() {
  const { params, response } = getContext()
  const file = getFile(params.id)

  if (!file) {
    response.writeHead(HTTP_STATUS.NOT_FOUND).end()

    return
  }

  response.writeHead(HTTP_STATUS.OK, {
    [HTTP_HEADER.CACHE_CONTROL]: CACHE_CONTROL.PUBLIC_IMMUTABLE,
    [HTTP_HEADER.CONTENT_TYPE]: file.mimeType
  })

  response.end(file.content)
}
