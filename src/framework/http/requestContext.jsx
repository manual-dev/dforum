import { AsyncLocalStorage } from 'node:async_hooks'

export const requests = new AsyncLocalStorage()

export function getRequestContext() {
  const context = requests.getStore()

  if (!context) {
    throw new Error(
      'Request context is only available during a request.'
    )
  }

  return context
}
