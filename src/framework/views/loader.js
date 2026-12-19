import { buildViewAssets } from './build.js'

import { transformSync } from 'esbuild'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const directory = path.dirname(fileURLToPath(import.meta.url))
const appDirectory = path.resolve(directory, '../../app')
const viewsDirectory = path.resolve(appDirectory, 'views')

export default function loadView(url, context, nextLoad) {
  const loaded = nextLoad(url, { ...context, format: 'module' })

  if (loaded.format !== 'module') {
    return loaded
  }

  const source = loaded.source.toString()

  const file = fileURLToPath(url)
  const isView =
    path.basename(file) === 'index.jsx' &&
    file.startsWith(`${viewsDirectory}${path.sep}`)

  let assets
  let scope

  if (isView) {
    assets = buildViewAssets(path.dirname(file))

    scope = path
      .relative(viewsDirectory, path.dirname(file))
      .split(path.sep)
      .join('/')
  }

  let javascript = transformSync(source, {
    loader: 'jsx',
    format: 'esm',
    jsx: 'automatic',
    jsxImportSource: '#jsx',
    ...(isView ? { sourcefile: 'view.jsx' } : {})
  }).code

  if (isView) {
    javascript += `\nview_default.apiScope = ${JSON.stringify(scope)};`

    if (assets.stylesheet) {
      javascript += `\nview_default.stylesheet = ${JSON.stringify(assets.stylesheet)};`
    }

    if (assets.browserScript) {
      javascript += `\nview_default.browserScript = ${JSON.stringify(assets.browserScript)};`
    }

    if (assets.assets.length) {
      javascript += `\nview_default.assets = ${JSON.stringify(assets.assets)};`
    }
  }

  return { ...loaded, source: javascript }
}
