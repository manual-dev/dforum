import { actionHandler } from './action-handler.js'

const trailingSlashes = /\/+$/u

function removeTrailingSlashes(pathname) {
  return pathname.replace(trailingSlashes, '') || '/'
}

export function formatPreloadLinks(stylesheets, assets, scripts) {
  const links = []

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

function buildViewManifest(View, Document, clientScript) {
  const rootStylesheet = Document?.stylesheet
  const baseScripts = [
    ...(clientScript ? [clientScript] : []),
    ...(View.browserScript ? [View.browserScript] : [])
  ]
  const baseStylesheets = View.stylesheet ? [View.stylesheet] : []
  const documentAssets = new Map()

  for (const asset of Document?.assets ?? []) {
    documentAssets.set(asset.href, asset)
  }

  const viewAssets = new Map()

  for (const asset of View.assets ?? []) {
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
  clientScript = ''
}) {
  const definitions = {
    '/api?fn=:fn': { handler: actionHandler },
    '/api': { handler: actionHandler },
    ...Object.fromEntries(
      Object.entries(appRoutes).map(([pathname, View]) => [
        pathname,
        {
          handler: viewHandler,
          View,
          Document,
          manifest: buildViewManifest(View, Document, clientScript)
        }
      ])
    ),
    ...(NotFound
      ? {
          '/*': {
            handler: viewHandler,
            View: NotFound,
            Document,
            manifest: buildViewManifest(
              NotFound,
              Document,
              clientScript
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

export function matchRoute(routes, requestUrl) {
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
}
