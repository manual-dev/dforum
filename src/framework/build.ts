import { existsSync, mkdirSync, readdirSync } from 'node:fs'
import path from 'node:path'

import type {
  BuildManifest,
  ClientBuildResult,
  StaticAsset,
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
const COMPRESSIBLE_EXTENSIONS = new Set([
  '.js',
  '.css',
  '.svg',
  '.map'
])

function scanViewDirectories(directory: string): string[] {
  if (!existsSync(directory)) {
    return []
  }

  const results: string[] = []

  for (const entry of readdirSync(directory, {
    withFileTypes: true
  })) {
    if (!entry.isDirectory()) {
      continue
    }

    const fullPath = path.join(directory, entry.name)

    if (existsSync(path.join(fullPath, 'index.tsx'))) {
      results.push(fullPath)
    }

    results.push(...scanViewDirectories(fullPath))
  }

  return results
}

async function writeArtifact(
  staticDir: string,
  artifact: Bun.BuildArtifact
): Promise<string> {
  const bytes = new Uint8Array(await artifact.arrayBuffer())
  const fileName = path.basename(artifact.path)
  const outputPath = path.join(staticDir, fileName)

  await Bun.write(outputPath, bytes)

  if (COMPRESSIBLE_EXTENSIONS.has(path.extname(outputPath))) {
    await Bun.write(
      `${outputPath}.zst`,
      Bun.zstdCompressSync(bytes, { level: 19 })
    )
  }

  return `/static/${fileName}`
}

async function buildViewAssets(
  staticDir: string,
  clientScript: string,
  viewDirectory: string
): Promise<ViewMetadata> {
  const apiScope = path
    .relative(viewsDirectory, viewDirectory)
    .split(path.sep)
    .join('/')
  const browserFile = path.join(viewDirectory, 'browser.ts')
  const hasBrowser = existsSync(browserFile)
  const stylesheetFile = path.join(viewDirectory, 'style.css')
  const hasStylesheet = existsSync(stylesheetFile)

  if (!hasBrowser && !hasStylesheet) {
    return { apiScope }
  }

  const virtualEntry = path.join(viewDirectory, '__view-entry.ts')
  const contents = [
    ...(hasBrowser ? [`import ${JSON.stringify(browserFile)}`] : []),
    ...(hasStylesheet ? [`import './style.css'`] : [])
  ].join('\n')

  const result = await Bun.build({
    entrypoints: [virtualEntry],
    files: { [virtualEntry]: contents },
    target: 'browser',
    format: 'esm',
    minify: true,
    sourcemap: 'external',
    splitting: false,
    publicPath: '/static',
    naming: { entry: '[hash].[ext]', asset: '[hash].[ext]' },
    external: [clientScript],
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
    const href = await writeArtifact(staticDir, artifact)

    if (artifact.kind === 'entry-point' && href.endsWith('.js')) {
      if (hasBrowser) {
        browserScript = href
      }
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
  mkdirSync(staticDir, { recursive: true })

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
    const href = await writeArtifact(staticDir, artifact)

    if (artifact.kind === 'entry-point' && href.endsWith('.js')) {
      clientScript = href
    }
  }

  const views: Record<string, ViewMetadata> = {}

  for (const viewDir of scanViewDirectories(viewsDirectory)) {
    const metadata = await buildViewAssets(
      staticDir,
      clientScript,
      viewDir
    )

    views[metadata.apiScope!] = metadata
  }

  const manifest: BuildManifest = { clientScript, staticDir, views }
  const manifestPath = path.join(
    path.dirname(staticDir),
    'manifest.json'
  )

  await Bun.write(manifestPath, JSON.stringify(manifest, null, 2))

  return { staticDir, clientScript, views, manifestPath }
}
