import { HTTP_HEADER, HTTP_STATUS, MIME_TYPE } from './consts.jsx'
import { requests } from './requestContext.jsx'

import { getLanguage } from '../i18n/index.jsx'
import { getRoute } from '../router/index.jsx'

export default async function handleRequest(request, response) {
  try {
    const route = getRoute(request.url ?? '/')
    const language = getLanguage(
      request.headers[HTTP_HEADER.COOKIE.toLowerCase()]
    )

    if (!route) {
      throw new Error(`No request handler for ${request.url}`)
    }

    response.setHeader(HTTP_HEADER.CONTENT_LANGUAGE, language.locale)

    await requests.run(
      { request, response, ...language, ...route },
      () => route.handler()
    )
  } catch {
    response.writeHead(HTTP_STATUS.INTERNAL_SERVER_ERROR, {
      [HTTP_HEADER.CONTENT_TYPE]: MIME_TYPE.PLAIN_TEXT
    })

    response.end('Internal server error')
  }
}
