import scanForModules from '../scanForModules.js'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const browserScripts = new Map()
const browserModules = new Map()
const browserFiles = new Map(
  scanForModules('browser.jsx').map((file) => [
    path.resolve(path.dirname(file), 'index.jsx'),
    file
  ])
)

export function getBrowserScript(id) {
  return browserScripts.get(id)
}

export function registerBrowserScript(browserScript) {
  browserScripts.set(browserScript.id, browserScript)
}

export function getBrowserModule(file) {
  return browserModules.get(file)
}

export function getBrowserFile(viewFile) {
  return browserFiles.get(path.resolve(fileURLToPath(viewFile)))
}

export function registerBrowserModule(file, source) {
  browserModules.set(file, source)
}

export function getBuiltinBrowserFiles() {
  const builtinDirectory = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    'builtins'
  )

  return [...browserFiles.values()].filter((file) =>
    file.startsWith(`${builtinDirectory}${path.sep}`)
  )
}
