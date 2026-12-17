import {
  getBrowserFile,
  getBuiltinBrowserFiles,
  getBrowserModule,
  registerBrowserModule,
  registerBrowserScript
} from './registry.js'

import { buildSync } from 'esbuild'
import { createHash } from 'node:crypto'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const directory = path.dirname(fileURLToPath(import.meta.url))

function getHandlers(file) {
  const result = buildSync({
    entryPoints: [file],
    bundle: false,
    format: 'esm',
    platform: 'browser',
    write: false,
    metafile: true
  })

  const output = Object.values(result.metafile.outputs).find(
    (output) => output.entryPoint
  )

  return output.exports.map((name) => {
    const id = createHash('sha256')
      .update(JSON.stringify([file, name]))
      .digest('base64url')
      .slice(0, 12)

    return { name, id }
  })
}

function createBrowserModule(handlers) {
  const exports = handlers.map(
    ({ name, id }, index) =>
      `const ref${index} = ${JSON.stringify({ id })}; export { ref${index} as ${name} };`
  )

  return exports.join('\n') || 'export {}'
}

function createBrowserEntry(file, handlers) {
  if (!handlers.length) {
    return `import ${JSON.stringify(file)}`
  }

  const runtime = path.join(
    directory,
    'builtins/registerHandlers.jsx'
  )

  const methods = handlers.map(
    ({ name, id }) =>
      `${JSON.stringify(id)}: browserHandlers[${JSON.stringify(name)}]`
  )

  return `
    import { register } from ${JSON.stringify(runtime)}
    import * as browserHandlers from ${JSON.stringify(file)}
    register({${methods.join(', ')}})
  `
}

function buildBrowserScript(viewUrl) {
  const file = getBrowserFile(viewUrl)

  if (!file) {
    return undefined
  }

  const handlers = getHandlers(file)

  registerBrowserModule(file, createBrowserModule(handlers))

  const result = buildSync({
    stdin: {
      contents: createBrowserEntry(file, handlers),
      resolveDir: path.dirname(file),
      sourcefile: 'browser-entry.jsx'
    },
    bundle: true,
    format: 'esm',
    platform: 'browser',
    outdir: 'memory',
    entryNames: '[hash]',
    write: false
  })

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

export function getBrowserScriptForView(viewUrl) {
  return buildBrowserScript(viewUrl)
}

export function getBuiltinBrowserScripts() {
  return getBuiltinBrowserFiles().map((file) =>
    buildBrowserScript(
      pathToFileURL(path.resolve(path.dirname(file), 'index.jsx'))
        .href
    )
  )
}

export default function loadBrowserScript(url, context, nextLoad) {
  const file = fileURLToPath(url)

  let source = getBrowserModule(file)

  if (!source) {
    buildBrowserScript(new URL('./index.jsx', url).href)
    source = getBrowserModule(file)
  }

  return {
    format: 'module',
    shortCircuit: true,
    source
  }
}
