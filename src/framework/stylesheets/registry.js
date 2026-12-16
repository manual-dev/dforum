import { existsSync } from 'node:fs'
import scanForModules from '../scanForModules.js'

import path from 'node:path'
import { fileURLToPath } from 'node:url'

const stylesheets = new Map()
const stylesheetFiles = new Map(
  scanForModules('style.css')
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
