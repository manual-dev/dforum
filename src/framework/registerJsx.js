import { transformSync } from 'esbuild'
import { registerHooks } from 'node:module'

registerHooks({
  load(url, context, nextLoad) {
    if (!url.endsWith('.jsx')) {
      return nextLoad(url, context)
    }

    const loaded = nextLoad(url, { ...context, format: 'module' })

    if (loaded.format !== 'module') {
      return loaded
    }

    return {
      ...loaded,
      source: transformSync(loaded.source.toString(), {
        loader: 'jsx',
        format: 'esm',
        jsx: 'automatic',
        jsxImportSource: '#jsx'
      }).code
    }
  }
})
