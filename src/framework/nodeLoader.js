import {
  ASSET_MIME_TYPE_BY_EXTENSION,
  loadAsset
} from './views/assets/index.js'
import loadView from './views/loader.js'

import { registerHooks } from 'node:module'
import path from 'node:path'

const assetExtensions = new Set(ASSET_MIME_TYPE_BY_EXTENSION.keys())

registerHooks({
  load(url, context, nextLoad) {
    if (assetExtensions.has(path.extname(new URL(url).pathname))) {
      return loadAsset(url)
    }

    if (url.endsWith('.jsx')) {
      return loadView(url, context, nextLoad)
    }

    return nextLoad(url, context)
  }
})
