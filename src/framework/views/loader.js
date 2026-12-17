import { prepareView } from '../browser-scripts/prepareView.js'
import scanForModules from '../scanForModules.js'
import { getStylesheetForView } from '../stylesheets/loader.js'
import { transformSync } from 'esbuild'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const directory = path.dirname(fileURLToPath(import.meta.url))
const appDirectory = path.resolve(directory, '../../app')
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

  let source = loaded.source.toString()

  const file = fileURLToPath(url)
  const viewName = viewNames.get(path.resolve(file))

  let browserSource
  let stylesheets = []
  let scope

  if (viewName) {
    const prepared = prepareView(source)

    source = prepared.serverSource
    browserSource = prepared.browserSource

    const stylesheet = getStylesheetForView(url)

    stylesheets = stylesheet ? [stylesheet] : []
    scope = path
      .relative(appDirectory, path.dirname(file))
      .split(path.sep)
      .join('/')
  }

  let javascript = transformSync(source, {
    loader: 'jsx',
    format: 'esm',
    jsx: 'automatic',
    jsxImportSource: '#jsx'
  }).code

  if (viewName) {
    javascript += `\n${viewName}.stylesheets = ${JSON.stringify(stylesheets)};\n${viewName}.apiScope = ${JSON.stringify(scope)};\n${viewName}.browserScope = ${JSON.stringify(scope)};\n${viewName}.browserFile = ${JSON.stringify(file)};\n${viewName}.browserSource = ${JSON.stringify(browserSource)};`
  }

  return { ...loaded, source: javascript }
}
