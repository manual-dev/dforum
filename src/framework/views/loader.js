import { getBrowserScriptForView } from '../browser-scripts/loader.js'
import scanForModules from '../scanForModules.js'
import { getStylesheetForView } from '../stylesheets/loader.js'
import { transformSync } from 'esbuild'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const viewNames = new Map(
  scanForModules('index.jsx').map((file) => [
    path.resolve(file),
    path.basename(path.dirname(file))
  ])
)

export default function loadView(url, context, nextLoad) {
  const loaded = nextLoad(url, { ...context, format: 'module' })

  if (loaded.format !== 'module') {
    return loaded
  }

  const source = loaded.source.toString()

  let javascript = transformSync(source, {
    loader: 'jsx',
    format: 'esm',
    jsx: 'automatic',
    jsxImportSource: '#jsx'
  }).code
  const viewName = viewNames.get(path.resolve(fileURLToPath(url)))

  if (viewName) {
    const browserScript = getBrowserScriptForView(url)
    const browserScripts = browserScript ? [browserScript.href] : []
    const stylesheet = getStylesheetForView(url)
    const stylesheets = stylesheet ? [stylesheet] : []

    javascript += `\n${viewName}.browserScripts = ${JSON.stringify(browserScripts)};\n${viewName}.stylesheets = ${JSON.stringify(stylesheets)};`
  }

  return { ...loaded, source: javascript }
}
