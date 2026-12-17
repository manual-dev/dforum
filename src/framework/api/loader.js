import getApiName from './getApiName.js'
import { getApiModule } from './registry.js'

import { fileURLToPath } from 'node:url'

export default function loadApi(url) {
  const file = fileURLToPath(new URL(`${url}.js`))
  const module = getApiModule(file)

  return {
    format: 'module',
    shortCircuit: true,
    source:
      Object.entries(module)
        .filter(
          ([name, apiFunction]) =>
            name !== 'default' && typeof apiFunction === 'function'
        )
        .map(([name]) => {
          const apiName = getApiName(file, name)

          return `export const ${name} = ${JSON.stringify(`/api?fn=${apiName}`)};`
        })
        .join('\n') || 'export {}'
  }
}
