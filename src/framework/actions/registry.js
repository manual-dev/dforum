import getActionName from './getActionName.js'

import scanForModules from '../scanForModules.js'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const actionFiles = new Map(
  scanForModules('actions.js').map((file) => [
    path.resolve(path.dirname(file), 'index.jsx'),
    file
  ])
)

const modules = new Map()

let actions
let preparation

export function getActionFile(viewUrl) {
  return actionFiles.get(path.resolve(fileURLToPath(viewUrl)))
}

export function getActionModule(file) {
  return modules.get(path.resolve(file))
}

export function prepareActions() {
  if (!preparation) {
    preparation = Promise.all(
      [...actionFiles.values()].map(async (file) => {
        const module = await import(pathToFileURL(file).href)

        modules.set(path.resolve(file), module)

        return Object.entries(module)
          .filter(
            ([name, action]) =>
              name !== 'default' && typeof action === 'function'
          )
          .map(([name, action]) => [
            getActionName(file, name),
            { name, action }
          ])
      })
    ).then((entries) => {
      actions = new Map(entries.flat())
    })
  }

  return preparation
}

export async function getAction(id) {
  await prepareActions()

  return actions.get(id)
}
