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

const VARY_HEADER = `${HTTP_HEADER.APP_NAVIGATION}, ${HTTP_HEADER.COOKIE}`
const viewManifestCache = new WeakMap()

function formatPreloadLinks(stylesheets, assets, scripts) {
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

function getViewManifest(View) {
  let manifest = viewManifestCache.get(View)

  if (manifest) {
    return manifest
  }

  const rootStylesheet = Document.stylesheet
  const baseScripts = [
    clientScript,
    ...(View.browserScript ? [View.browserScript] : [])
  ]
  const baseStylesheets = View.stylesheet ? [View.stylesheet] : []
  const documentAssets = new Map()

  for (const asset of Document.assets ?? []) {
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

  manifest = {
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

  viewManifestCache.set(View, manifest)

  return manifest
}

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
  const manifest = getViewManifest(View)
  const initialAssets = appNavigation
    ? manifest.viewAssets
    : manifest.fullAssets

  context.subscriptions = new Set()
  context.apiScope = View.apiScope
  context.browserScripts = new Set(manifest.baseScripts)
  context.pageStylesheets = new Set(manifest.baseStylesheets)
  context.preloadAssets = new Map(initialAssets)

  const page = View()

  if (!appNavigation) {
    const hasDynamicAssets =
      context.pageStylesheets.size !==
        manifest.baseStylesheets.length ||
      context.browserScripts.size !== manifest.baseScripts.length ||
      context.preloadAssets.size !== manifest.fullAssets.size
    const preloads = hasDynamicAssets
      ? formatPreloadLinks(
          new Set([
            ...(manifest.rootStylesheet
              ? [manifest.rootStylesheet]
              : []),
            ...context.pageStylesheets
          ]),
          context.preloadAssets,
          context.browserScripts
        )
      : manifest.fullPreloads

    if (preloads.length) {
      response.writeEarlyHints({ link: preloads })
    }
  }

  response.setHeader(HTTP_HEADER.VARY, VARY_HEADER)
  response.writeHead(response.statusCode || HTTP_STATUS.OK, {
    [HTTP_HEADER.CONTENT_TYPE]: MIME_TYPE.HTML
  })

  response.end(
    renderToString(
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
  )
}
