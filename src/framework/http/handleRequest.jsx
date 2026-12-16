import { HTTP_HEADER, HTTP_STATUS, MIME_TYPE } from './consts.jsx'
import { requests } from './requestContext.jsx'

import { getRoute } from '../router/index.jsx'

export default async function handleRequest(request, response) {
  try {
    const route = getRoute(request.url ?? '/')

    if (!route) {
      throw new Error(`No request handler for ${request.url}`)
    }

    await requests.run({ request, response, ...route }, () =>
      route.handler()
    )
  } catch {
    response.writeHead(HTTP_STATUS.INTERNAL_SERVER_ERROR, {
      [HTTP_HEADER.CONTENT_TYPE]: MIME_TYPE.PLAIN_TEXT
    })

    response.end('Internal server error')
  }
}
