import getActionName from './getActionName.js'
import { getActionFile, getActionModule } from './registry.js'

import { fileURLToPath, pathToFileURL } from 'node:url'

export function resolveActionImport(specifier, context, nextResolve) {
  if (specifier !== './actions' || !context.parentURL) {
    return nextResolve(specifier, context)
  }

  const file = getActionFile(context.parentURL)

  if (!file) {
    return nextResolve(specifier, context)
  }

  return {
    url: `${pathToFileURL(file).href}?action-module`,
    shortCircuit: true
  }
}

export function loadActionModule(url, context, nextLoad) {
  if (!url.endsWith('?action-module')) {
    return nextLoad(url, context)
  }

  const actionUrl = new URL(url)

  actionUrl.search = ''

  const file = fileURLToPath(actionUrl)
  const module = getActionModule(file)

  return {
    format: 'module',
    shortCircuit: true,
    source:
      Object.entries(module)
        .filter(
          ([name, action]) =>
            name !== 'default' && typeof action === 'function'
        )
        .map(([name]) => {
          const actionName = getActionName(file, name)

          return `export const ${name} = ${JSON.stringify(`/api?fn=${actionName}`)};`
        })
        .join('\n') || 'export {}'
  }
}
