import { globSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const directory = path.dirname(fileURLToPath(import.meta.url))
const appDirectory = path.resolve(directory, '../../app')
const builtinDirectory = path.resolve(directory, '../views/builtin')

const scripts = new Map()
const browserModules = new Map()
const browserFiles = new Map(
  [appDirectory, builtinDirectory]
    .flatMap((root) =>
      globSync('**/browser.jsx', { cwd: root }).map((file) =>
        path.resolve(root, file)
      )
    )
    .map((file) => [
      path.resolve(path.dirname(file), 'index.jsx'),
      file
    ])
)

export function getScript(id) {
  return scripts.get(id)
}

export function registerScript(script) {
  scripts.set(script.id, script)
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
