import { getBrowserModule } from './scripts/registry.js'
import transformBrowserScript from './scripts/transformBrowserScript.js'
import { registerStylesheet } from './stylesheets/registry.js'

import { buildSync, transformSync } from 'esbuild'
import { registerHooks } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

// WHY: good lord is this ugly but it has to work for now
const stylesheetImport =
  /(?:from\s*|import\s*)['"]([^'"]+\.css)['"]/gu
const defaultFunctionExport =
  /export\s+default\s+function\s+([\w$]+)/u

const stylesheetModules = new Map()

function transformJavaScript(source) {
  return {
    javascript: transformSync(source, {
      loader: 'jsx',
      format: 'esm',
      jsx: 'automatic',
      jsxImportSource: '#jsx'
    }).code
  }
}

function transformStylesheet(url) {
  if (stylesheetModules.has(url)) {
    return stylesheetModules.get(url)
  }

  const file = fileURLToPath(url)
  const result = buildSync({
    stdin: {
      contents: `import style from './${path.basename(file)}'; export default style`,
      resolveDir: path.dirname(file),
      sourcefile: 'style.jsx'
    },
    bundle: true,
    format: 'esm',
    loader: { '.css': 'local-css' },
    outdir: 'memory',
    entryNames: '[hash]',
    platform: 'node',
    write: false
  })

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

function transformView(url, source) {
  const hrefs = [...source.matchAll(stylesheetImport)]
    .map(([, specifier]) => {
      const stylesheetUrl = new URL(specifier, url).href

      return transformStylesheet(stylesheetUrl).stylesheet?.href
    })
    .filter(Boolean)

  const module = transformJavaScript(source)
  const defaultFunction = source.match(defaultFunctionExport)?.[1]
  const browserScript = defaultFunction
    ? transformBrowserScript(url)
    : undefined
  const metadata = defaultFunction
    ? `${defaultFunction}.scripts = ${JSON.stringify(browserScript ? [browserScript.href] : [])};\n${defaultFunction}.stylesheets = ${JSON.stringify(hrefs)};`
    : ''

  return {
    javascript: `${module.javascript}\n${metadata}`
  }
}

registerHooks({
  load(url, context, nextLoad) {
    if (url.endsWith('.css')) {
      const module = transformStylesheet(url)

      return {
        format: 'module',
        shortCircuit: true,
        source: module.javascript
      }
    }

    if (url.endsWith('/browser.jsx')) {
      const file = fileURLToPath(url)

      let source = getBrowserModule(file)

      if (!source) {
        transformBrowserScript(new URL('./index.jsx', url).href)
        source = getBrowserModule(file)
      }

      return {
        format: 'module',
        shortCircuit: true,
        source
      }
    }

    if (!url.endsWith('.jsx')) {
      return nextLoad(url, context)
    }

    const loaded = nextLoad(url, { ...context, format: 'module' })

    if (loaded.format !== 'module') {
      return loaded
    }

    const module = transformView(url, loaded.source.toString())

    return { ...loaded, source: module.javascript }
  }
})
