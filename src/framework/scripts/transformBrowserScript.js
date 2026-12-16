import { registerBrowserModule, registerScript } from './registry.js'

import { buildSync } from 'esbuild'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const browserHandler =
  /export\s+(?:async\s+)?function\s+([\w$]+)\s*\(/gu
const browserArrowHandler =
  /export\s+(?:const|let|var)\s+([\w$]+)\s*=\s*(?:async\s*)?(?:function\b|\([^)]*\)\s*=>|[\w$]+\s*=>)/gu

const frameworkDirectory = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../'
)

const serverDirectories = [
  'handlers',
  'jsx',
  'http',
  'router',
  'scripts',
  'stylesheets',
  'views'
].map((directory) => path.join(frameworkDirectory, `${directory}/*`))

const serverFiles = [
  path.join(frameworkDirectory, 'index.jsx'),
  path.join(frameworkDirectory, 'nodeLoader.js'),
  '*routes.jsx',
  '*server.jsx',
  '*.server.jsx'
]

function getHandlers(file, source) {
  const handlers = [
    ...source.matchAll(browserHandler),
    ...source.matchAll(browserArrowHandler)
  ].sort((left, right) => left.index - right.index)

  return handlers.map(([, name]) => {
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
    frameworkDirectory,
    'browser/registerHandlers.jsx'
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

export default function transformBrowserScript(viewUrl) {
  const viewFile = fileURLToPath(viewUrl)
  const file = path.join(path.dirname(viewFile), 'browser.jsx')

  let source

  try {
    source = readFileSync(file, 'utf8')
  } catch (error) {
    if (error.code === 'ENOENT') {
      return undefined
    }

    throw error
  }

  const handlers = getHandlers(file, source)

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
    write: false,
    metafile: true,
    external: [
      ...serverDirectories,
      '#http',
      '#jsx/jsx-runtime',
      'node:*',
      ...serverFiles
    ]
  })

  const externalImport = Object.values(result.metafile.outputs)
    .flatMap((output) => output.imports)
    .find((item) => item.external)

  if (externalImport) {
    throw new Error(
      `${externalImport.path} is a server module and cannot be imported by a browser script.`
    )
  }

  const output = result.outputFiles.find((file) =>
    file.path.endsWith('.js')
  )

  const id = path.basename(output.path, '.js')
  const script = {
    id,
    href: `/public/script?id=${encodeURIComponent(id)}`,
    content: output.text
  }

  registerScript(script)

  return script
}
