import { registerBrowserScript } from './registry.js'

import { ASSET_LOADER } from '../assets/files.js'
import { registerBuiltAssets } from '../assets/loader.js'
import { buildSync } from 'esbuild'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const directory = path.dirname(fileURLToPath(import.meta.url))
const frameworkScript = path.resolve(directory, 'modules/index.js')
const browserScripts = new Map()

function buildBrowserScript(file, entryNames = '[hash]') {
  const entry = path.resolve(file)
  const cached = browserScripts.get(entry)

  if (cached) {
    return cached
  }

  const result = buildSync({
    entryPoints: [entry],
    bundle: true,
    format: 'esm',
    platform: 'browser',
    publicPath: '/public/file',
    assetNames: '[hash].[ext]',
    loader: ASSET_LOADER,
    outdir: 'memory',
    entryNames,
    write: false
  })

  const output = result.outputFiles.find((file) =>
    file.path.endsWith('.js')
  )

  registerBuiltAssets(result.outputFiles)

  const id = path.basename(output.path, '.js')
  const href = `/public/script/${id}.js`

  registerBrowserScript({ id, href, content: output.text })
  browserScripts.set(entry, href)

  return href
}

export function buildViewBrowserScripts(files) {
  return [...new Set(files)].map((file) => buildBrowserScript(file))
}

export function getFrameworkBrowserScript() {
  return buildBrowserScript(frameworkScript, 'framework-[hash]')
}
