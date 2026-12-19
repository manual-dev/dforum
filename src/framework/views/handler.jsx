import { clientScript } from './client/build.js'

import Document from '../../app/views/@Root/index.jsx'
import {
  getContext,
  HTTP_HEADER,
  HTTP_METHOD,
  HTTP_STATUS,
  MIME_TYPE
} from '../http/index.jsx'
import { locales } from '../i18n/index.jsx'
import { renderToString } from '../jsx/index.jsx'

export default function viewHandler() {
  const context = getContext()
  const { request, response, View } = context

  if (request.method !== HTTP_METHOD.GET) {
    response.writeHead(HTTP_STATUS.METHOD_NOT_ALLOWED, {
      [HTTP_HEADER.ALLOW]: HTTP_METHOD.GET,
      [HTTP_HEADER.CONTENT_TYPE]: MIME_TYPE.PLAIN_TEXT
    })

    response.end('Method not allowed')

    return
  }

  const appNavigation =
    request.headers[HTTP_HEADER.APP_NAVIGATION.toLowerCase()] === '1'
  const documentAssets = appNavigation ? [] : (Document.assets ?? [])

  context.subscriptions = new Set()
  context.apiScope = View.apiScope
  context.browserScripts = new Set()
  context.pageStylesheets = new Set()
  context.preloadAssets = new Map()

  if (View.browserScript) {
    context.browserScripts.add(View.browserScript)
  }

  if (View.stylesheet) {
    context.pageStylesheets.add(View.stylesheet)
  }

  for (const asset of [...documentAssets, ...(View.assets ?? [])]) {
    context.preloadAssets.set(asset.href, asset)
  }

  const page = View()
  const rootStylesheet = Document.stylesheet
  const pageStylesheets = [...context.pageStylesheets]
  const scripts = [...context.browserScripts]
  const stylesheets = new Set(
    [
      ...(appNavigation ? [] : [rootStylesheet]),
      ...pageStylesheets
    ].filter(Boolean)
  )
  const preloads = [
    ...[...stylesheets].map(
      (href) => `<${href}>; rel=preload; as=style`
    ),
    ...[...context.preloadAssets.values()].map(
      ({ href, as }) =>
        `<${href}>; rel=preload; as=${as}${as === 'font' ? '; crossorigin' : ''}`
    ),
    ...[...scripts, clientScript].map(
      (src) => `<${src}>; rel=modulepreload`
    )
  ]

  if (preloads.length) {
    response.writeEarlyHints({ link: preloads })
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
        browserScripts: scripts,
        rootStylesheet,
        pageStylesheets,
        locale: context.locale,
        locales,
        liveTopics: context.subscriptions
      })
    )
  )
}
