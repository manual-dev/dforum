import loadBrowserScript from './browser-scripts/loader.js'
import loadStylesheet from './stylesheets/loader.js'
import loadView from './views/loader.js'

import { registerHooks } from 'node:module'

registerHooks({
  load(url, context, nextLoad) {
    if (url.endsWith('.css')) {
      return loadStylesheet(url, context, nextLoad)
    }

    if (url.endsWith('/browser.jsx')) {
      return loadBrowserScript(url, context, nextLoad)
    }

    if (url.endsWith('.jsx')) {
      return loadView(url, context, nextLoad)
    }

    return nextLoad(url, context)
  }
})
