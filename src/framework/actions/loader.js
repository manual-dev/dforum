import getActionName from './getActionName.js'
import { getActionModule } from './registry.js'

import { fileURLToPath } from 'node:url'

export default function loadActions(url) {
  const file = fileURLToPath(new URL(`${url}.js`))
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
