import { build, buildSync } from 'esbuild'
import { contentType, lookup } from 'mime-types'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const frameworkDirectory = path.dirname(
  fileURLToPath(import.meta.url)
)

const rootDirectory = path.resolve(frameworkDirectory, '../..')
const viewsDirectory = path.resolve(rootDirectory, 'src/app/views')
const anyPath = /.*/u
const viewIndex = /index\.jsx$/u

const ASSET_EXTENSIONS = [
  '.avif',
  '.gif',
  '.ico',
  '.jpeg',
  '.jpg',
  '.mp3',
  '.mp4',
  '.mov',
  '.ogg',
  '.otf',
  '.pdf',
  '.png',
  '.svg',
  '.ttf',
  '.vtt',
  '.wav',
  '.webm',
  '.webp',
  '.wasm',
  '.woff',
  '.woff2',
  '.xml'
]
const ASSET_EXTENSION_SET = new Set(ASSET_EXTENSIONS)
const ASSET_LOADERS = Object.fromEntries(
  ASSET_EXTENSIONS.map((ext) => [ext, 'file'])
)

function registerBuiltFiles(files, outputFiles) {
  for (const file of outputFiles) {
    const mimeType = contentType(path.extname(file.path))

    if (mimeType) {
      files.set(path.basename(file.path), {
        content: file.contents,
        mimeType
      })
    }
  }
}

function buildBrowserBundle(files, options) {
  const result = buildSync({
    bundle: true,
    format: 'esm',
    platform: 'browser',
    publicPath: '/public/file',
    assetNames: '[hash].[ext]',
    outdir: 'memory',
    write: false,
    ...options
  })

  registerBuiltFiles(files, result.outputFiles)

  return result.outputFiles
}

function buildViewAssets(files, clientScript, directory) {
  const hasBrowser = existsSync(path.resolve(directory, 'browser.js'))
  const hasStylesheet = existsSync(
    path.resolve(directory, 'style.css')
  )

  if (!hasBrowser && !hasStylesheet) {
    return {
      browserScript: undefined,
      stylesheet: undefined,
      assets: []
    }
  }

  const imports = [
    ...(hasBrowser ? [`import './browser.js'`] : []),
    ...(hasStylesheet ? [`import './style.css'`] : [])
  ]
  const outputFiles = buildBrowserBundle(files, {
    stdin: {
      contents: imports.join('\n'),
      resolveDir: directory,
      sourcefile: 'view-entry.js'
    },
    entryNames: '[hash]',
    loader: { ...ASSET_LOADERS, '.css': 'css' },
    external: [clientScript]
  })

  const browserOutput = hasBrowser
    ? outputFiles.find((file) => file.path.endsWith('.js'))
    : undefined
  const stylesheetOutput = outputFiles.find((file) =>
    file.path.endsWith('.css')
  )

  const assets = []

  for (const file of outputFiles) {
    const ext = path.extname(file.path)

    if (!ASSET_EXTENSION_SET.has(ext)) {
      continue
    }

    const mimeType = lookup(ext) || ''

    if (mimeType.startsWith('image/')) {
      assets.push({
        href: `/public/file/${path.basename(file.path)}`,
        as: 'image'
      })
    } else if (mimeType.startsWith('font/')) {
      assets.push({
        href: `/public/file/${path.basename(file.path)}`,
        as: 'font'
      })
    }
  }

  return {
    browserScript: browserOutput
      ? `/public/file/${path.basename(browserOutput.path)}`
      : undefined,
    stylesheet: stylesheetOutput
      ? `/public/file/${path.basename(stylesheetOutput.path)}`
      : undefined,
    assets
  }
}

export function createAssetsPlugin(files, clientScript) {
  return {
    name: 'dforum-build',
    setup(build) {
      build.onResolve({ filter: anyPath }, (args) => {
        if (
          args.namespace === 'file' &&
          args.kind === 'import-statement' &&
          ASSET_EXTENSION_SET.has(path.extname(args.path))
        ) {
          return {
            path: path.resolve(args.resolveDir, args.path),
            namespace: 'dforum-asset'
          }
        }

        return undefined
      })

      build.onLoad(
        { filter: anyPath, namespace: 'dforum-asset' },
        (args) => {
          const content = readFileSync(args.path)
          const extension = path.extname(args.path)
          const id = `${createHash('sha256').update(content).digest('hex').slice(0, 16)}${extension}`

          files.set(id, {
            content,
            mimeType:
              contentType(extension) || 'application/octet-stream'
          })

          return {
            loader: 'js',
            contents: `export default ${JSON.stringify(`/public/file/${id}`)}`
          }
        }
      )

      build.onResolve({ filter: viewIndex }, (args) => {
        if (args.namespace === 'dforum-view') {
          return { path: args.path, namespace: 'file' }
        }

        const resolved = path.resolve(args.resolveDir, args.path)

        if (
          resolved.startsWith(`${viewsDirectory}${path.sep}`) &&
          path.basename(resolved) === 'index.jsx'
        ) {
          return { path: resolved, namespace: 'dforum-view' }
        }

        return undefined
      })

      build.onLoad(
        { filter: anyPath, namespace: 'dforum-view' },
        (args) => {
          const viewDirectory = path.dirname(args.path)
          const assets = buildViewAssets(
            files,
            clientScript,
            viewDirectory
          )

          const apiScope = path
            .relative(viewsDirectory, viewDirectory)
            .split(path.sep)
            .join('/')

          const metadata = {
            apiScope,
            ...(assets.stylesheet
              ? { stylesheet: assets.stylesheet }
              : {}),
            ...(assets.browserScript
              ? { browserScript: assets.browserScript }
              : {}),
            ...(assets.assets.length ? { assets: assets.assets } : {})
          }

          return {
            loader: 'js',
            resolveDir: viewDirectory,
            contents: [
              `import View from ${JSON.stringify(args.path)}`,
              `Object.assign(View, ${JSON.stringify(metadata)})`,
              `export default View`
            ].join('\n')
          }
        }
      )
    }
  }
}

export function buildClient() {
  const files = new Map()
  const clientEntry = path.resolve(
    frameworkDirectory,
    'client/index.js'
  )

  const outputFiles = buildBrowserBundle(files, {
    entryPoints: [clientEntry],
    loader: ASSET_LOADERS,
    entryNames: 'client-[hash]'
  })

  const output = outputFiles.find((file) => file.path.endsWith('.js'))

  return {
    files,
    clientScript: `/public/file/${path.basename(output.path)}`
  }
}

export async function buildServerEntry(
  entryFile,
  outFile,
  client = buildClient()
) {
  await build({
    entryPoints: [entryFile],
    bundle: true,
    format: 'esm',
    platform: 'node',
    packages: 'external',
    jsx: 'automatic',
    jsxImportSource: '#jsx',
    outfile: outFile,
    plugins: [createAssetsPlugin(client.files, client.clientScript)]
  })

  return client
}
