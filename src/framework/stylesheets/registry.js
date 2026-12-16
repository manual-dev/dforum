import { existsSync, globSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const directory = path.dirname(fileURLToPath(import.meta.url))
const appDirectory = path.resolve(directory, '../../app')
const builtinDirectory = path.resolve(directory, '../views/builtin')

const stylesheets = new Map()
const stylesheetFiles = new Map(
  [appDirectory, builtinDirectory]
    .flatMap((root) =>
      globSync('**/style.css', { cwd: root }).map((file) =>
        path.resolve(root, file)
      )
    )
    .filter((file) =>
      existsSync(path.join(path.dirname(file), 'index.jsx'))
    )
    .map((file) => [
      path.resolve(path.dirname(file), 'index.jsx'),
      file
    ])
)

export function getStylesheet(id) {
  return stylesheets.get(id)
}

export function registerStylesheet(stylesheet) {
  stylesheets.set(stylesheet.id, stylesheet)
}

export function getStylesheetFile(viewFile) {
  return stylesheetFiles.get(path.resolve(fileURLToPath(viewFile)))
}
