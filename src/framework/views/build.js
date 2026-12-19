import {
  ASSET_LOADER,
  ASSET_MIME_TYPE_BY_EXTENSION,
  registerBuiltFiles
} from './assets/index.js'
import { clientScript } from './client/build.js'

import { buildSync } from 'esbuild'
import { existsSync } from 'node:fs'
import path from 'node:path'

export function buildViewAssets(directory) {
  const browserFile = path.resolve(directory, 'browser.js')
  const stylesheetFile = path.resolve(directory, 'style.css')
  const hasBrowserFile = existsSync(browserFile)
  const hasStylesheetFile = existsSync(stylesheetFile)

  const imports = [
    `import ${JSON.stringify(clientScript)}`,
    ...(hasBrowserFile ? [`import './browser.js'`] : []),
    ...(hasStylesheetFile ? [`import './style.css'`] : [])
  ]
  const result = buildSync({
    stdin: {
      contents: imports.join('\n'),
      resolveDir: directory,
      sourcefile: 'view-entry.js'
    },
    bundle: true,
    format: 'esm',
    platform: 'browser',
    publicPath: '/public/file',
    entryNames: '[hash]',
    assetNames: '[hash].[ext]',
    loader: { ...ASSET_LOADER, '.css': 'css' },
    external: [clientScript],
    outdir: 'memory',
    write: false
  })

  const browserOutput = result.outputFiles.find((file) =>
    file.path.endsWith('.js')
  )

  const stylesheetOutput = result.outputFiles.find((file) =>
    file.path.endsWith('.css')
  )

  registerBuiltFiles(result.outputFiles)

  const assets = result.outputFiles.flatMap((file) => {
    const mimeType = ASSET_MIME_TYPE_BY_EXTENSION.get(
      path.extname(file.path)
    )

    const as = mimeType?.startsWith('image/')
      ? 'image'
      : mimeType?.startsWith('font/')
        ? 'font'
        : undefined

    return as
      ? [{ href: `/public/file/${path.basename(file.path)}`, as }]
      : []
  })

  return {
    browserScript: `/public/file/${path.basename(browserOutput.path)}`,
    stylesheet: stylesheetOutput
      ? `/public/file/${path.basename(stylesheetOutput.path)}`
      : undefined,
    assets
  }
}
