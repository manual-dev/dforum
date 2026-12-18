import { registerStylesheet } from './registry.js'

import { ASSET_LOADER } from '../assets/files.js'
import { registerBuiltAssets } from '../assets/loader.js'
import { buildSync } from 'esbuild'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const directory = path.dirname(fileURLToPath(import.meta.url))
const appDirectory = path.resolve(directory, '../../app')
const builtStylesheets = new Map()

export function buildStylesheet(files) {
  const stylesheets = [...new Set(files)].filter(Boolean)

  if (!stylesheets.length) {
    return undefined
  }

  const key = stylesheets.join('\n')
  const cached = builtStylesheets.get(key)

  if (cached) {
    return cached.href
  }

  const result = buildSync({
    stdin: {
      contents: stylesheets
        .map(
          (file) =>
            `@import ${JSON.stringify(path.relative(appDirectory, file))};`
        )
        .join('\n'),
      resolveDir: appDirectory,
      sourcefile: 'page.css',
      loader: 'css'
    },
    bundle: true,
    outdir: 'memory',
    entryNames: '[hash]',
    assetNames: '[hash].[ext]',
    publicPath: '/public/file',
    loader: { ...ASSET_LOADER, '.css': 'css' },
    write: false
  })

  registerBuiltAssets(result.outputFiles)

  const output = result.outputFiles.find((file) =>
    file.path.endsWith('.css')
  )

  if (!output) {
    return undefined
  }

  const id = path.basename(output.path, '.css')
  const stylesheet = {
    id,
    href: `/public/stylesheet?id=${encodeURIComponent(id)}`,
    content: output.text
  }

  registerStylesheet(stylesheet)
  builtStylesheets.set(key, stylesheet)

  return stylesheet.href
}
