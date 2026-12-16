import { renderToString } from './jsx.js'

import { build } from 'esbuild'
import { fileURLToPath } from 'node:url'

export default async function loadJsxView(path) {
  const result = await build({
    entryPoints: [path],
    bundle: true,
    format: 'esm',
    inject: [fileURLToPath(new URL('./jsx.js', import.meta.url))],
    jsx: 'transform',
    jsxFactory: 'jsx',
    jsxFragment: 'Fragment',
    platform: 'node',
    tsconfigRaw: {
      compilerOptions: {
        jsx: 'react',
        jsxFactory: 'jsx',
        jsxFragmentFactory: 'Fragment'
      }
    },
    write: false
  })

  const [output] = result.outputFiles
  const module = await import(
    `data:text/javascript;base64,${Buffer.from(output.contents).toString('base64')}`
  )

  return renderToString(module.default())
}
