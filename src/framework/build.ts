import path from 'node:path'

import type {
  ClientBuildResult,
  StaticAsset,
  ViewComponent,
  ViewMetadata
} from './types.ts'

const frameworkDirectory = import.meta.dir
const rootDirectory = path.resolve(frameworkDirectory, '../..')
const viewsDirectory = path.resolve(rootDirectory, 'src/app/views')
const cacheDirectory = path.join(
  rootDirectory,
  'node_modules/.cache/dforum'
)

const defaultStaticDir = path.join(cacheDirectory, 'static')
const viewModules = import.meta.glob<ViewComponent>(
  '../app/views/**/index.tsx',
  { eager: true, import: 'default' }
)

async function buildViewAssets(
  staticDir: string,
  viewDirectory: string
): Promise<ViewMetadata> {
  const apiScope = path
    .relative(viewsDirectory, viewDirectory)
    .split(path.sep)
    .join('/')

  const browserFile = path.join(viewDirectory, 'browser.ts')
  const stylesheetFile = path.join(viewDirectory, 'style.css')
  const entrypoints: string[] = []

  if (await Bun.file(browserFile).exists()) {
    entrypoints.push(browserFile)
  }

  if (await Bun.file(stylesheetFile).exists()) {
    entrypoints.push(stylesheetFile)
  }

  if (!entrypoints.length) {
    return { apiScope }
  }

  const result = await Bun.build({
    entrypoints,
    target: 'browser',
    format: 'esm',
    minify: true,
    sourcemap: 'external',
    splitting: false,
    publicPath: '/static',
    naming: { entry: '[hash].[ext]', asset: '[hash].[ext]' },
    outdir: staticDir
  })

  if (!result.success) {
    throw new AggregateError(
      result.logs,
      `Browser build failed for view "${apiScope}"`
    )
  }

  let browserScript: string | undefined
  let stylesheet: string | undefined
  const assets: StaticAsset[] = []

  for (const artifact of result.outputs) {
    const href = `/static/${path.basename(artifact.path)}`

    if (artifact.kind === 'entry-point' && href.endsWith('.js')) {
      browserScript = href
    } else if (href.endsWith('.css')) {
      stylesheet = href
    } else if (artifact.type.startsWith('image/')) {
      assets.push({ href, as: 'image' })
    } else if (artifact.type.startsWith('font/')) {
      assets.push({ href, as: 'font' })
    }
  }

  return {
    apiScope,
    ...(stylesheet ? { stylesheet } : {}),
    ...(browserScript ? { browserScript } : {}),
    ...(assets.length ? { assets } : {})
  }
}

export async function buildBrowserAssets(
  staticDir = defaultStaticDir
): Promise<ClientBuildResult> {
  const clientEntry = path.join(frameworkDirectory, 'client/index.ts')
  const clientResult = await Bun.build({
    entrypoints: [clientEntry],
    target: 'browser',
    format: 'esm',
    minify: true,
    sourcemap: 'external',
    splitting: false,
    publicPath: '/static',
    naming: { entry: 'client-[hash].[ext]', asset: '[hash].[ext]' },
    outdir: staticDir
  })

  if (!clientResult.success) {
    throw new AggregateError(
      clientResult.logs,
      'Client shell build failed'
    )
  }

  let clientScript = ''

  for (const artifact of clientResult.outputs) {
    const href = `/static/${path.basename(artifact.path)}`

    if (artifact.kind === 'entry-point' && href.endsWith('.js')) {
      clientScript = href
    }
  }

  for (const [file, View] of Object.entries(viewModules)) {
    const viewDir = path.dirname(
      path.resolve(frameworkDirectory, file)
    )

    const metadata = await buildViewAssets(staticDir, viewDir)

    Object.assign(View, metadata)
  }

  return { staticDir, clientScript }
}
