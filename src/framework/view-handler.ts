import { getContext } from './http.ts'
import { locales } from './i18n.ts'
import { renderToString } from './jsx.ts'

import { StatusCodes } from 'http-status-codes'

export function viewHandler(): Response {
  const context = getContext()
  const { request, View, Document, manifest, headers } = context

  if (!View || !Document || !manifest) {
    throw new Error('Route is missing view metadata.')
  }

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
  const initialAssets = appNavigation
    ? manifest.viewAssets
    : manifest.fullAssets

  context.subscriptions = new Set()
  context.apiScope = context.apiScope || View.apiScope || 'app'
  context.browserScripts = new Set(manifest.baseScripts)
  context.pageStylesheets = new Set(manifest.baseStylesheets)
  context.preloadAssets = new Map(initialAssets)

  const page = View()
  const html = renderToString(
    Document({
      children: page,
      browserScripts: [...context.browserScripts],
      rootStylesheet: manifest.rootStylesheet,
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
