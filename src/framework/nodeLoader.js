import { MIME_TYPE_BY_EXTENSION } from './assets/files.js'
import { loadAsset } from './assets/loader.js'
import loadStylesheet from './stylesheets/loader.js'
import loadView from './views/loader.js'

import { registerHooks } from 'node:module'
import path from 'node:path'

const assetExtensions = new Set(MIME_TYPE_BY_EXTENSION.keys())

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (context.parentURL && specifier.endsWith('/style')) {
      return {
        url: new URL(specifier, context.parentURL).href,
        shortCircuit: true
      }
    }

    if (
      context.parentURL &&
      (specifier.startsWith('./') || specifier.startsWith('../')) &&
      assetExtensions.has(path.extname(specifier))
    ) {
      return {
        url: new URL(specifier, context.parentURL).href,
        shortCircuit: true
      }
    }

    return nextResolve(specifier, context)
  },
  load(url, context, nextLoad) {
    if (url.endsWith('/style')) {
      return loadStylesheet(url)
    }

    if (assetExtensions.has(path.extname(new URL(url).pathname))) {
      return loadAsset(url)
    }

    if (url.endsWith('.jsx')) {
      return loadView(url, context, nextLoad)
    }

    return nextLoad(url, context)
  }
})
