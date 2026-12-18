import Document from '../../app/views/@Root/index.jsx'
import {
  buildViewBrowserScripts,
  getFrameworkBrowserScript
} from '../browser-scripts/index.jsx'
import {
  getContext,
  HTTP_HEADER,
  HTTP_METHOD,
  HTTP_STATUS,
  MIME_TYPE
} from '../http/index.jsx'
import { locales } from '../i18n/index.jsx'
import { renderToString } from '../jsx/index.jsx'
import { buildStylesheet } from '../stylesheets/index.jsx'

export default function viewHandler() {
  const context = getContext()
  const { request, response, View, styles: viewStyles } = context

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
  context.browserFiles = new Set()
  context.pageStyles = new Set(viewStyles)

  if (View.browserFile) {
    context.browserFiles.add(View.browserFile)
  }

  const page = View()
  const rootStylesheet = buildStylesheet([Document.stylesheet])
  const pageStylesheet = buildStylesheet([...context.pageStyles])
  const frameworkScript = getFrameworkBrowserScript()
  const scripts = buildViewBrowserScripts([...context.browserFiles])
  const appNavigation =
    request.headers[HTTP_HEADER.APP_NAVIGATION.toLowerCase()] === '1'
  const stylesheets = new Set(
    [
      ...(appNavigation ? [] : [rootStylesheet]),
      pageStylesheet
    ].filter(Boolean)
  )
  const preloads = [
    ...[...stylesheets].map(
      (href) => `<${href}>; rel=preload; as=style`
    ),
    ...[...scripts, ...(appNavigation ? [] : [frameworkScript])].map(
      (src) => `<${src}>; rel=modulepreload`
    )
  ]

  if (preloads.length) {
    response.writeEarlyHints({ [HTTP_HEADER.LINK]: preloads })
    // WHY: just commenting this out for now because double script loads.  response.setHeader(HTTP_HEADER.LINK, preloads.join(', '))
  }

  response.setHeader(
    HTTP_HEADER.VARY,
    [HTTP_HEADER.APP_NAVIGATION, HTTP_HEADER.COOKIE].join(', ')
  )

  response.writeHead(response.statusCode || HTTP_STATUS.OK, {
    [HTTP_HEADER.CONTENT_TYPE]: MIME_TYPE.HTML
  })

  response.end(
    renderToString(
      Document({
        children: page,
        frameworkScript,
        browserScripts: scripts,
        rootStylesheet,
        pageStylesheet,
        locale: context.locale,
        locales,
        liveTopics: context.subscriptions
      })
    )
  )
}
