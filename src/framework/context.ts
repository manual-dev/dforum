import { AsyncLocalStorage } from 'node:async_hooks'

import type { RequestContext } from './types.ts'

export const requests = new AsyncLocalStorage<RequestContext>()

export function getContext(): RequestContext {
  const context = requests.getStore()

  if (!context) {
    throw new Error(
      'Request context is only available during a request.'
    )
  }

  return context
}
