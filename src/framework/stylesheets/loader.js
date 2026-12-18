import { getStylesheetFile, registerStylesheet } from './registry.js'

import { ASSET_LOADER } from '../assets/files.js'
import { registerBuiltAssets } from '../assets/loader.js'
import { buildSync } from 'esbuild'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const stylesheetModules = new Map()

function buildStylesheet(url) {
  if (stylesheetModules.has(url)) {
    return stylesheetModules.get(url)
  }

  const file = fileURLToPath(url)
  const result = buildSync({
    stdin: {
      contents: "import css from './style.css'; export default css",
      resolveDir: path.dirname(file),
      sourcefile: 'style.jsx'
    },
    bundle: true,
    format: 'esm',
    outdir: 'memory',
    entryNames: '[hash]',
    assetNames: '[hash].[ext]',
    publicPath: '/public/file',
    platform: 'node',
    loader: { ...ASSET_LOADER, '.css': 'local-css' },
    write: false
  })

  registerBuiltAssets(result.outputFiles)

  const stylesheet = result.outputFiles.find((file) =>
    file.path.endsWith('.css')
  )

  const stylesheetId = stylesheet
    ? path.basename(stylesheet.path, '.css')
    : undefined
  const stylesheetHref = stylesheetId
    ? `/public/stylesheet?id=${encodeURIComponent(stylesheetId)}`
    : undefined
  const javascript = result.outputFiles.find((file) =>
    file.path.endsWith('.js')
  ).text

  const module = {
    javascript: `${javascript}\nexport const href = ${JSON.stringify(stylesheetHref)};`,
    stylesheet: stylesheet
      ? {
          content: stylesheet.text,
          id: stylesheetId,
          href: stylesheetHref
        }
      : undefined
  }

  stylesheetModules.set(url, module)

  if (module.stylesheet) {
    registerStylesheet(module.stylesheet)
  }

  return module
}

export function getStylesheetForView(viewUrl) {
  const file = getStylesheetFile(viewUrl)

  if (!file) {
    return undefined
  }

  return buildStylesheet(pathToFileURL(file).href).stylesheet?.href
}

export default function loadStylesheet(url) {
  const module = buildStylesheet(`${url}.css`)

  return {
    format: 'module',
    shortCircuit: true,
    source: module.javascript
  }
}
