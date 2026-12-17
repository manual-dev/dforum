import { registerBrowserScript } from './registry.js'

import scanForModules from '../scanForModules.js'
import { build, buildSync } from 'esbuild'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const VIEW_MODULE = /^dforum:view$/
const ANY_MODULE = /.*/
const STYLE_MODULE = /^\.\/style$/
const EXTERNAL_MODULE = /^(?:#(?:http|database|live|jsx\/)|node:)/
const directory = path.dirname(fileURLToPath(import.meta.url))
const runtime = path.resolve(
  directory,
  'builtins/registerHandlers.jsx'
)

const browserModules = new Map()

function registerScript(result) {
  const output = result.outputFiles.find((file) =>
    file.path.endsWith('.js')
  )

  const id = path.basename(output.path, '.js')
  const browserScript = {
    id,
    href: `/public/script?id=${encodeURIComponent(id)}`,
    content: output.text
  }

  registerBrowserScript(browserScript)

  return browserScript
}

async function buildBrowserEntry(contents, resolveDir, plugins = []) {
  const result = await build({
    stdin: {
      contents,
      resolveDir,
      sourcefile: 'browser-entry.jsx'
    },
    bundle: true,
    format: 'esm',
    platform: 'browser',
    jsx: 'automatic',
    jsxImportSource: '#jsx',
    outdir: 'memory',
    entryNames: '[hash]',
    write: false,
    plugins
  })

  return registerScript(result)
}

export async function buildViewBrowserScript({
  file,
  scope,
  handlers,
  source
}) {
  if (!handlers.length || !source) {
    return undefined
  }

  const key = JSON.stringify([file, scope, handlers, source])

  if (browserModules.has(key)) {
    return browserModules.get(key)
  }

  const imports = handlers
    .map((name, index) => `${name} as handler${index}`)
    .join(', ')

  const bindings = handlers
    .map(
      (name, index) =>
        `${JSON.stringify(`${scope}/${name}`)}: handler${index}`
    )
    .join(', ')

  const plugin = {
    name: 'view-browser-module',
    setup(build) {
      build.onResolve({ filter: VIEW_MODULE }, () => ({
        path: file,
        namespace: 'view-browser-module'
      }))

      build.onLoad(
        { filter: ANY_MODULE, namespace: 'view-browser-module' },
        () => ({
          contents: source,
          loader: 'jsx',
          resolveDir: path.dirname(file)
        })
      )

      build.onResolve({ filter: STYLE_MODULE }, () => ({
        path: 'style',
        namespace: 'view-style'
      }))

      build.onLoad(
        { filter: ANY_MODULE, namespace: 'view-style' },
        () => ({
          contents: 'export default {}'
        })
      )

      build.onResolve({ filter: EXTERNAL_MODULE }, (args) => ({
        path: args.path,
        external: true
      }))
    }
  }
  const script = await buildBrowserEntry(
    `import { register } from ${JSON.stringify(runtime)}; import { ${imports} } from 'dforum:view'; register({${bindings}});`,
    path.dirname(file),
    [plugin]
  )

  browserModules.set(key, script)

  return script
}

export function getBuiltinBrowserScripts() {
  const builtinDirectory = path.resolve(directory, 'builtins')
  const files = scanForModules('browser.jsx').filter((file) =>
    file.startsWith(`${builtinDirectory}${path.sep}`)
  )

  return files.map((file) =>
    registerScript(
      buildSync({
        entryPoints: [file],
        bundle: true,
        format: 'esm',
        platform: 'browser',
        outdir: 'memory',
        entryNames: '[hash]',
        write: false
      })
    )
  )
}
