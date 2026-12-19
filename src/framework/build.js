import { build, buildSync, context } from 'esbuild'
import { lookup } from 'mime-types'
import { createHash } from 'node:crypto'
import {
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync
} from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  constants as zlibConstants,
  zstdCompressSync
} from 'node:zlib'

const frameworkDirectory = path.dirname(
  fileURLToPath(import.meta.url)
)

const rootDirectory = path.resolve(frameworkDirectory, '../..')
const viewsDirectory = path.resolve(rootDirectory, 'src/app/views')
const defaultStaticDir = path.join(
  rootDirectory,
  'node_modules/.cache/dforum/static'
)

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
const COMPRESSIBLE_EXTENSIONS = new Set([
  '.js',
  '.css',
  '.svg',
  '.map'
])
const ASSET_LOADERS = Object.fromEntries(
  ASSET_EXTENSIONS.map((ext) => [ext, 'file'])
)

const zstdOptions = {
  params: { [zlibConstants.ZSTD_c_compressionLevel]: 19 }
}

function compressFile(filePath) {
  if (!COMPRESSIBLE_EXTENSIONS.has(path.extname(filePath))) {
    return
  }

  const content = readFileSync(filePath)

  writeFileSync(
    `${filePath}.zst`,
    zstdCompressSync(content, zstdOptions)
  )
}

function buildBrowserBundle(staticDir, options) {
  const result = buildSync({
    bundle: true,
    format: 'esm',
    platform: 'browser',
    minify: true,
    sourcemap: 'external',
    publicPath: '/static',
    assetNames: '[hash].[ext]',
    outdir: staticDir,
    write: true,
    ...options
  })

  const outputs = result.metafile
    ? Object.keys(result.metafile.outputs)
    : []

  for (const output of outputs) {
    compressFile(output)
  }

  return outputs
}

function buildViewAssets(staticDir, clientScript, directory) {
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
  const outputs = buildBrowserBundle(staticDir, {
    stdin: {
      contents: imports.join('\n'),
      resolveDir: directory,
      sourcefile: 'view-entry.js'
    },
    entryNames: '[hash]',
    loader: { ...ASSET_LOADERS, '.css': 'css' },
    external: [clientScript],
    metafile: true
  })

  const browserOutput = hasBrowser
    ? outputs.find((file) => file.endsWith('.js'))
    : undefined
  const stylesheetOutput = outputs.find((file) =>
    file.endsWith('.css')
  )

  const assets = []

  for (const file of outputs) {
    const ext = path.extname(file)

    if (!ASSET_EXTENSION_SET.has(ext)) {
      continue
    }

    const mimeType = lookup(ext) || ''

    if (mimeType.startsWith('image/')) {
      assets.push({
        href: `/static/${path.basename(file)}`,
        as: 'image'
      })
    } else if (mimeType.startsWith('font/')) {
      assets.push({
        href: `/static/${path.basename(file)}`,
        as: 'font'
      })
    }
  }

  return {
    browserScript: browserOutput
      ? `/static/${path.basename(browserOutput)}`
      : undefined,
    stylesheet: stylesheetOutput
      ? `/static/${path.basename(stylesheetOutput)}`
      : undefined,
    assets
  }
}

const anyFilter = /.*/
const indexJsxFilter = /index\.jsx$/

export function createAssetsPlugin(staticDir, clientScript) {
  return {
    name: 'dforum-build',
    setup(build) {
      build.onResolve({ filter: anyFilter }, (args) => {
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
        { filter: anyFilter, namespace: 'dforum-asset' },
        (args) => {
          const content = readFileSync(args.path)
          const extension = path.extname(args.path)
          const id = `${createHash('sha256').update(content).digest('hex').slice(0, 16)}${extension}`
          const outputPath = path.join(staticDir, id)

          writeFileSync(outputPath, content)
          compressFile(outputPath)

          return {
            loader: 'js',
            contents: `export default ${JSON.stringify(`/static/${id}`)}`
          }
        }
      )

      build.onResolve({ filter: indexJsxFilter }, (args) => {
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
        { filter: anyFilter, namespace: 'dforum-view' },
        (args) => {
          const viewDirectory = path.dirname(args.path)
          const assets = buildViewAssets(
            staticDir,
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

          const watchFiles = ['browser.js', 'style.css']
            .map((file) => path.resolve(viewDirectory, file))
            .filter((file) => existsSync(file))

          return {
            loader: 'js',
            resolveDir: viewDirectory,
            watchDirs: [viewDirectory],
            watchFiles,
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

export function buildClient(staticDir = defaultStaticDir) {
  mkdirSync(staticDir, { recursive: true })

  const clientEntry = path.resolve(
    frameworkDirectory,
    'client/index.js'
  )

  const outputs = buildBrowserBundle(staticDir, {
    entryPoints: [clientEntry],
    loader: ASSET_LOADERS,
    entryNames: 'client-[hash]',
    metafile: true
  })

  const output = outputs.find((file) => file.endsWith('.js'))

  return {
    staticDir,
    clientScript: `/static/${path.basename(output)}`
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
    plugins: [
      createAssetsPlugin(client.staticDir, client.clientScript)
    ]
  })

  return client
}

const FRAMEWORK_IMPORT_MAP = new Map([
  ['#http', './http.js'],
  ['#i18n', './i18n.js'],
  ['#live', './live.js'],
  ['#jsx/jsx-runtime', './jsx.js'],
  ['#database', './database.js']
])

export async function watchAppBundle(
  outFile,
  onRebuild,
  client = buildClient()
) {
  let isFirstBuild = true
  const outDir = path.dirname(outFile)

  const externalsPlugin = {
    name: 'dforum-framework-externals',
    setup(buildInstance) {
      buildInstance.onResolve({ filter: /^#/ }, (args) => {
        const target = FRAMEWORK_IMPORT_MAP.get(args.path)

        if (!target) {
          return undefined
        }

        const absolute = path.resolve(frameworkDirectory, target)
        const relative = path
          .relative(outDir, absolute)
          .split(path.sep)
          .join('/')

        return {
          path: relative.startsWith('.') ? relative : `./${relative}`,
          external: true
        }
      })
    }
  }

  const notifyPlugin = {
    name: 'dforum-notify-rebuild',
    setup(buildInstance) {
      buildInstance.onEnd(async (result) => {
        if (isFirstBuild) {
          isFirstBuild = false

          return
        }

        if (result.errors.length === 0) {
          await onRebuild(client)
        }
      })
    }
  }

  const ctx = await context({
    stdin: {
      contents: [
        `export { default as appRoutes } from './src/app/routes.jsx'`,
        `export { default as Document } from './src/app/views/@Root/index.jsx'`,
        `export { default as NotFound } from './src/app/views/NotFound/index.jsx'`
      ].join('\n'),
      resolveDir: rootDirectory,
      sourcefile: 'dforum-app-entry.js'
    },
    bundle: true,
    format: 'esm',
    platform: 'node',
    packages: 'external',
    jsx: 'automatic',
    jsxImportSource: '#jsx',
    outfile: outFile,
    plugins: [
      externalsPlugin,
      createAssetsPlugin(client.staticDir, client.clientScript),
      notifyPlugin
    ]
  })

  await ctx.rebuild()
  await ctx.watch()

  return { ...client, ctx }
}

export async function watchServerEntry(
  entryFile,
  outFile,
  onRebuild,
  client = buildClient()
) {
  let isFirstBuild = true

  const notifyPlugin = {
    name: 'dforum-notify-rebuild',
    setup(buildInstance) {
      buildInstance.onEnd(async (result) => {
        if (isFirstBuild) {
          isFirstBuild = false

          return
        }

        if (result.errors.length === 0) {
          await onRebuild(client)
        }
      })
    }
  }

  const ctx = await context({
    entryPoints: [entryFile],
    bundle: true,
    format: 'esm',
    platform: 'node',
    packages: 'external',
    jsx: 'automatic',
    jsxImportSource: '#jsx',
    outfile: outFile,
    plugins: [
      createAssetsPlugin(client.staticDir, client.clientScript),
      notifyPlugin
    ]
  })

  await ctx.rebuild()
  await ctx.watch()

  return { ...client, ctx }
}
