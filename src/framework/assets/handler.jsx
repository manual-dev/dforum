import { getAsset } from './registry.js'

import {
  CACHE_CONTROL,
  getContext,
  HTTP_HEADER,
  HTTP_STATUS
} from '../http/index.jsx'

export default function assetHandler() {
  const { params, response } = getContext()
  const asset = getAsset(params.id)

  if (!asset) {
    response.writeHead(HTTP_STATUS.NOT_FOUND).end()

    return
  }

  response.writeHead(HTTP_STATUS.OK, {
    [HTTP_HEADER.CACHE_CONTROL]: CACHE_CONTROL.PUBLIC_IMMUTABLE,
    [HTTP_HEADER.CONTENT_TYPE]: asset.mimeType
  })

  response.end(asset.content)
}
