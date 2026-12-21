import { getContext } from './context.ts'
import { locales } from './i18n.ts'
import { renderToString } from './jsx.ts'
import { Document } from './view-modules.ts'

import { StatusCodes } from 'http-status-codes'

export function viewHandler(): Response {
  const context = getContext()
  const { request, headers } = context
  const View = context.View!

  if (request.method !== 'GET') {
    return new Response('Method not allowed', {
      status: StatusCodes.METHOD_NOT_ALLOWED,
      headers: {
        'Allow': 'GET',
        'Content-Type': 'text/plain; charset=utf-8'
      }
    })
  }

  const appNavigation = request.headers.get('app-navigation') === '1'
  const initialAssets = new Map(
    [
      ...(appNavigation ? [] : (Document.assets ?? [])),
      ...(View.assets ?? [])
    ].map((asset) => [asset.href, asset])
  )

  context.subscriptions = new Set()
  context.browserScripts = new Set(
    [Document.frameworkScript, View.browserScript].filter(
      (script): script is string => Boolean(script)
    )
  )

  context.pageStylesheets = new Set(
    View.stylesheet ? [View.stylesheet] : []
  )

  context.preloadAssets = initialAssets

  const page = View()
  const html = renderToString(
    Document({
      children: page,
      browserScripts: [...context.browserScripts],
      rootStylesheet: Document.stylesheet,
      pageStylesheets: [...context.pageStylesheets],
      locale: context.locale,
      locales,
      liveTopics: context.subscriptions
    })
  )

  headers.set('Vary', 'App-Navigation, Cookie')
  headers.set('Content-Type', 'text/html; charset=utf-8')
  headers.set('Content-Security-Policy', "frame-ancestors 'self'")

  return new Response(html, {
    status: context.statusCode || StatusCodes.OK,
    headers
  })
}
