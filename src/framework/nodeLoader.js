import loadApi from './api/loader.js'
import { prepareApiModules } from './api/registry.js'
import loadBrowserScript from './browser-scripts/loader.js'
import loadSql from './database/loader.js'
import loadStylesheet from './stylesheets/loader.js'
import loadView from './views/loader.js'

import { registerHooks } from 'node:module'

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (
      context.parentURL &&
      (specifier.endsWith('/api') ||
        specifier.endsWith('/browser') ||
        specifier.endsWith('/style'))
    ) {
      return {
        url: new URL(specifier, context.parentURL).href,
        shortCircuit: true
      }
    }

    return nextResolve(specifier, context)
  },
  load(url, context, nextLoad) {
    if (url.endsWith('/api')) {
      return loadApi(url)
    }

    if (url.endsWith('.sql')) {
      return loadSql(url)
    }

    if (url.endsWith('/style')) {
      return loadStylesheet(url)
    }

    if (url.endsWith('/browser')) {
      return loadBrowserScript(url)
    }

    if (url.endsWith('.jsx')) {
      return loadView(url, context, nextLoad)
    }

    return nextLoad(url, context)
  }
})

await prepareApiModules()
