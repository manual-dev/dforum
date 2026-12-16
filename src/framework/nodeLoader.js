import {
  getBrowserModule,
  transformBrowserScript
} from './scripts/index.jsx'
import { transformStylesheet } from './stylesheets/index.jsx'
import { transformView } from './views/index.jsx'

import { transformSync } from 'esbuild'
import { registerHooks } from 'node:module'
import { fileURLToPath } from 'node:url'

// WHY: good lord is this ugly but it has to work for now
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

    const module = transformView({
      url,
      source: loaded.source.toString(),
      transformJavaScript
    })

    return { ...loaded, source: module.javascript }
  }
})
