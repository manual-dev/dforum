import scanForModules from '../scanForModules.js'
import { getStylesheetForView } from '../stylesheets/loader.js'
import { transformSync } from 'esbuild'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const directory = path.dirname(fileURLToPath(import.meta.url))
const appDirectory = path.resolve(directory, '../../app')
const viewsDirectory = path.resolve(appDirectory, 'views')
const views = new Set(
  scanForModules('index.jsx').map((file) => path.resolve(file))
)

export default function loadView(url, context, nextLoad) {
  const loaded = nextLoad(url, { ...context, format: 'module' })

  if (loaded.format !== 'module') {
    return loaded
  }

  const source = loaded.source.toString()

  const file = fileURLToPath(url)
  const isView = views.has(path.resolve(file))

  let browserFile
  let stylesheets = []
  let scope

  if (isView) {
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
    javascript += `\nview_default.stylesheets = ${JSON.stringify(stylesheets)};\nview_default.apiScope = ${JSON.stringify(scope)};`

    if (browserFile) {
      javascript += `\nview_default.browserFile = ${JSON.stringify(browserFile)};`
    }
  }

  return { ...loaded, source: javascript }
}
