import scanForModules from '../scanForModules.js'

import path from 'node:path'
import { fileURLToPath } from 'node:url'

const viewNames = new Map(
  scanForModules('index.jsx').map((file) => [
    path.resolve(file),
    path.basename(path.dirname(file))
  ])
)

export default function transformView({
  url,
  source,
  transformJavaScript,
  getBrowserScriptForView,
  getStylesheetForView
}) {
  const viewName = viewNames.get(path.resolve(fileURLToPath(url)))

  if (!viewName) {
    return undefined
  }

  const module = transformJavaScript(source)
  const stylesheet = getStylesheetForView(url)
  const stylesheets = stylesheet ? [stylesheet] : []
  const browserScript = getBrowserScriptForView(url)
  const browserScripts = browserScript ? [browserScript.href] : []
  const metadata = `${viewName}.browserScripts = ${JSON.stringify(browserScripts)};\n${viewName}.stylesheets = ${JSON.stringify(stylesheets)};`

  return {
    javascript: `${module.javascript}\n${metadata}`
  }
}
