import scanForModules from '../scanForModules.js'
import { getStylesheetForView } from '../stylesheets/loader.js'
import { transformSync } from 'esbuild'
import { existsSync } from 'node:fs'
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

  const source = loaded.source.toString()

  const file = fileURLToPath(url)
  const viewName = viewNames.get(path.resolve(file))

  let browserFile
  let stylesheets = []
  let scope

  if (viewName) {
    const stylesheet = getStylesheetForView(url)

    const colocatedBrowserFile = path.resolve(
      path.dirname(file),
      'browser.js'
    )

    browserFile = existsSync(colocatedBrowserFile)
      ? colocatedBrowserFile
      : undefined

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
    javascript += `\n${viewName}.stylesheets = ${JSON.stringify(stylesheets)};\n${viewName}.apiScope = ${JSON.stringify(scope)};`

    if (browserFile) {
      javascript += `\n${viewName}.browserFile = ${JSON.stringify(browserFile)};`
    }
  }

  return { ...loaded, source: javascript }
}
