import transformBrowserScript, {
  getBrowserScriptForView
} from './browser-scripts/transform.js'
import transformStylesheet, {
  getStylesheetForView
} from './stylesheets/transform.js'
import transformView from './views/transform.js'
import { getBrowserModule } from './browser-scripts/registry.js'

import { transformSync } from 'esbuild'
import { registerHooks } from 'node:module'
import { fileURLToPath } from 'node:url'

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

    const source = loaded.source.toString()
    const module =
      transformView({
        url,
        source,
        transformJavaScript,
        getBrowserScriptForView,
        getStylesheetForView
      }) ?? transformJavaScript(source)

    return { ...loaded, source: module.javascript }
  }
})
