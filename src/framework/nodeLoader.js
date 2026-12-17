import {
  loadActionModule,
  resolveActionImport
} from './actions/loader.js'
import { prepareActions } from './actions/registry.js'
import loadBrowserScript from './browser-scripts/loader.js'
import loadSql from './database/loader.js'
import loadStylesheet from './stylesheets/loader.js'
import loadView from './views/loader.js'

import { registerHooks } from 'node:module'

registerHooks({
  resolve: resolveActionImport,
  load(url, context, nextLoad) {
    if (url.endsWith('?action-module')) {
      return loadActionModule(url, context, nextLoad)
    }

    if (url.endsWith('.sql')) {
      return loadSql(url, context, nextLoad)
    }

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

await prepareActions()
