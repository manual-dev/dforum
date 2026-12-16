import { buildSync, transformSync } from 'esbuild'
import { registerHooks } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const stylesheets = new Map()

function transformJavaScript(source) {
  return {
    javascript: transformSync(source, {
      loader: 'jsx',
      format: 'esm',
      jsx: 'automatic',
      jsxImportSource: '#jsx'
    }).code
  }
}

function transformStylesheet(url) {
  const file = fileURLToPath(url)
  const result = buildSync({
    stdin: {
      contents: `import style from './${path.basename(file)}'; export default style`,
      resolveDir: path.dirname(file),
      sourcefile: 'style.jsx'
    },
    bundle: true,
    format: 'esm',
    loader: { '.css': 'local-css' },
    outdir: 'memory',
    entryNames: '[hash]',
    platform: 'node',
    write: false
  })

  const stylesheet = result.outputFiles.find((file) =>
    file.path.endsWith('.css')
  )

  const stylesheetId = stylesheet
    ? path.basename(stylesheet.path, '.css')
    : undefined

  return {
    javascript: result.outputFiles.find((file) =>
      file.path.endsWith('.js')
    ).text,
    stylesheet: stylesheet
      ? {
          content: stylesheet.text,
          id: stylesheetId,
          href: `/public/stylesheet?id=${encodeURIComponent(stylesheetId)}`
        }
      : undefined
  }
}

registerHooks({
  load(url, context, nextLoad) {
    if (url.endsWith('.css')) {
      const module = transformStylesheet(url)

      stylesheets.set(url, module.stylesheet)

      return {
        format: 'module',
        shortCircuit: true,
        source: module.javascript
      }
    }

    if (!url.endsWith('.jsx')) {
      return nextLoad(url, context)
    }

    const loaded = nextLoad(url, { ...context, format: 'module' })

    if (loaded.format !== 'module') {
      return loaded
    }

    const module = transformJavaScript(loaded.source.toString())

    return { ...loaded, source: module.javascript }
  }
})
