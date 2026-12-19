import {
  ASSET_LOADER,
  registerBuiltFiles
} from '../assets/index.js'
import { buildSync } from 'esbuild'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const directory = path.dirname(fileURLToPath(import.meta.url))
const clientEntry = path.resolve(directory, 'index.js')

function buildClientScript() {
  const result = buildSync({
    entryPoints: [clientEntry],
    bundle: true,
    format: 'esm',
    platform: 'browser',
    publicPath: '/public/file',
    assetNames: '[hash].[ext]',
    loader: ASSET_LOADER,
    outdir: 'memory',
    entryNames: 'client-[hash]',
    write: false
  })

  const output = result.outputFiles.find((file) =>
    file.path.endsWith('.js')
  )

  registerBuiltFiles(result.outputFiles)

  return `/public/file/${path.basename(output.path)}`
}

export const clientScript = buildClientScript()
