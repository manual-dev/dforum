import { actionHandler } from './action-handler.ts'
import {
  mediaHandler,
  originalMediaHandler,
  uploadHandler
} from './media-handler.ts'

import type {
  CompiledRoute,
  CreateRoutesOptions,
  DocumentComponent,
  MatchedRoute,
  RouteDefinition,
  StaticAsset,
  ViewComponent,
  ViewManifest
} from './types.ts'

const trailingSlashes = /\/+$/u

function removeTrailingSlashes(pathname: string): string {
  return pathname.replace(trailingSlashes, '') || '/'
}

export function formatPreloadLinks(
  stylesheets: Iterable<string>,
  assets: Map<string, StaticAsset>,
  scripts: Iterable<string>
): string[] {
  const links: string[] = []

  for (const href of stylesheets) {
    links.push(`<${href}>; rel=preload; as=style`)
  }

  for (const { href, as } of assets.values()) {
    const crossorigin = as === 'font' ? '; crossorigin' : ''

    links.push(`<${href}>; rel=preload; as=${as}${crossorigin}`)
  }

  for (const src of scripts) {
    links.push(`<${src}>; rel=modulepreload`)
  }

  return links
}

function buildViewManifest(
  View: ViewComponent,
  Document: DocumentComponent | undefined,
  clientScript: string,
  meta?: {
    stylesheet?: string
    browserScript?: string
    assets?: StaticAsset[]
  },
  docMeta?: { stylesheet?: string; assets?: StaticAsset[] }
): ViewManifest {
  const rootStylesheet = docMeta?.stylesheet ?? Document?.stylesheet
  const viewBrowserScript = meta?.browserScript ?? View.browserScript
  const viewStylesheet = meta?.stylesheet ?? View.stylesheet
  const baseScripts = [
    ...(clientScript ? [clientScript] : []),
    ...(viewBrowserScript ? [viewBrowserScript] : [])
  ]
  const baseStylesheets = viewStylesheet ? [viewStylesheet] : []
  const documentAssets = new Map<string, StaticAsset>()

  for (const asset of docMeta?.assets ?? Document?.assets ?? []) {
    documentAssets.set(asset.href, asset)
  }

  const viewAssets = new Map<string, StaticAsset>()

  for (const asset of meta?.assets ?? View.assets ?? []) {
    viewAssets.set(asset.href, asset)
  }

  const fullStylesheets = new Set([
    ...(rootStylesheet ? [rootStylesheet] : []),
    ...baseStylesheets
  ])
  const fullAssets = new Map([...documentAssets, ...viewAssets])

  return {
    rootStylesheet,
    baseScripts,
    baseStylesheets,
    viewAssets,
    fullAssets,
    fullPreloads: formatPreloadLinks(
      fullStylesheets,
      fullAssets,
      baseScripts
    )
  }
}

export function createRoutes({
  appRoutes = {},
  Document,
  NotFound,
  viewHandler,
  clientScript = '',
  viewManifests = {}
}: CreateRoutesOptions): CompiledRoute[] {
  const docMeta = viewManifests['@Root']
  const manifestsByKey = new Map<string, (typeof viewManifests)[string]>()

  for (const [key, value] of Object.entries(viewManifests)) {
    manifestsByKey.set(key.toLowerCase(), value)
  }

  const definitions: Record<string, RouteDefinition> = {
    '/api?fn=:fn': { handler: actionHandler },
    '/api': { handler: actionHandler },
    '/upload': { handler: uploadHandler },
    '/media/:id/original': { handler: originalMediaHandler },
    '/media/:file': { handler: mediaHandler },
    ...Object.fromEntries(
      Object.entries(appRoutes).map(([pathname, View]) => {
        const rawScope =
          View.apiScope || pathname.replace(/^\/+/u, '') || 'Home'
        const meta =
          viewManifests[rawScope] ??
          manifestsByKey.get(rawScope.toLowerCase())
        const apiScope = meta?.apiScope ?? rawScope

        return [
          pathname,
          {
            handler: viewHandler,
            View,
            Document,
            apiScope,
            manifest: buildViewManifest(
              View,
              Document,
              clientScript,
              meta,
              docMeta
            )
          }
        ]
      })
    ),
    ...(NotFound
      ? {
          '/*': {
            handler: viewHandler,
            View: NotFound,
            Document,
            apiScope: NotFound.apiScope || 'NotFound',
            manifest: buildViewManifest(
              NotFound,
              Document,
              clientScript,
              viewManifests['NotFound'],
              docMeta
            )
          }
        }
      : {})
  }

  return Object.entries(definitions).map(([route, definition]) => {
    const [pathname, search] = route.split('?')

    return {
      pattern: new URLPattern({
        pathname: removeTrailingSlashes(pathname),
        ...(search ? { search } : {})
      }),
      definition
    }
  })
}

export function matchRoute(
  routes: CompiledRoute[],
  requestUrl: string
): MatchedRoute | undefined {
  const url = new URL(requestUrl, 'http://localhost')

  url.pathname = removeTrailingSlashes(url.pathname)

  for (const { pattern, definition } of routes) {
    const match = pattern.exec(url)

    if (match) {
      return {
        ...definition,
        params: {
          ...match.pathname.groups,
          ...match.search.groups
        }
      }
    }
  }

  return undefined
}
