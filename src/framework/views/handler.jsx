import Document from '../../app/Document/index.jsx'
import { buildViewBrowserScript } from '../browser-scripts/index.jsx'
import {
  getContext,
  HTTP_HEADER,
  HTTP_METHOD,
  HTTP_STATUS,
  MIME_TYPE
} from '../http/index.jsx'
import { renderToString } from '../jsx/index.jsx'

export default async function viewHandler() {
  const context = getContext()
  const {
    request,
    response,
    View,
    browserScripts: viewBrowserScripts,
    styles: viewStyles
  } = context

  if (request.method !== HTTP_METHOD.GET) {
    response.writeHead(HTTP_STATUS.METHOD_NOT_ALLOWED, {
      [HTTP_HEADER.ALLOW]: HTTP_METHOD.GET,
      [HTTP_HEADER.CONTENT_TYPE]: MIME_TYPE.PLAIN_TEXT
    })

    response.end('Method not allowed')

    return
  }

  context.subscriptions = new Set()
  context.apiScope = View.apiScope
  context.browserScope = View.browserScope
  context.browserHandlers = new Set()

  const page = View()
  const browserScript = await buildViewBrowserScript({
    file: View.browserFile,
    scope: View.browserScope,
    handlers: [...context.browserHandlers],
    source: View.browserSource
  })

  const browserScripts = [
    ...viewBrowserScripts,
    ...(browserScript ? [browserScript.href] : [])
  ]
  const styles = [...Document.stylesheets, ...viewStyles]

  response.writeHead(response.statusCode || HTTP_STATUS.OK, {
    [HTTP_HEADER.CONTENT_TYPE]: MIME_TYPE.HTML
  })

  response.end(
    renderToString(
      Document({
        children: page,
        browserScripts,
        styles,
        liveTopics: context.subscriptions
      })
    )
  )
}
