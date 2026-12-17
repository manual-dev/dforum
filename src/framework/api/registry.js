import getApiName from './getApiName.js'

import scanForModules from '../scanForModules.js'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const apiFiles = scanForModules('api.js')

const modules = new Map()

let apiFunctions
let preparation

export function getApiModule(file) {
  return modules.get(path.resolve(file))
}

export function prepareApiModules() {
  if (!preparation) {
    preparation = Promise.all(
      apiFiles.map(async (file) => {
        const module = await import(pathToFileURL(file).href)

        modules.set(path.resolve(file), module)

        return Object.entries(module)
          .filter(
            ([name, apiFunction]) =>
              name !== 'default' && typeof apiFunction === 'function'
          )
          .map(([name, apiFunction]) => [
            getApiName(file, name),
            { name, apiFunction }
          ])
      })
    ).then((entries) => {
      apiFunctions = new Map(entries.flat())
    })
  }

  return preparation
}

export async function getApiFunction(id) {
  await prepareApiModules()

  return apiFunctions.get(id)
}
