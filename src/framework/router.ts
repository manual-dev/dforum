import { actionHandler } from './action-handler.ts'
import {
  mediaHandler,
  originalMediaHandler,
  uploadHandler
} from './media-handler.ts'
import { viewHandler } from './view-handler.ts'
import { viewModules } from './view-modules.ts'

import type { CompiledRoute, MatchedRoute } from './types.ts'

const trailingSlashes = /\/+$/u

function removeTrailingSlashes(pathname: string): string {
  return pathname.replace(trailingSlashes, '') || '/'
}

const viewRoutes = Object.values(viewModules)
  .flatMap(({ route, default: View }) =>
    route ? [{ route, View }] : []
  )
  .sort(
    (left, right) =>
      Number(left.route === '/*') - Number(right.route === '/*')
  )

const routes: CompiledRoute[] = [
  {
    pattern: new URLPattern({ pathname: '/api', search: 'fn=:fn' }),
    definition: { handler: actionHandler }
  },
  {
    pattern: new URLPattern({ pathname: '/api' }),
    definition: { handler: actionHandler }
  },
  {
    pattern: new URLPattern({ pathname: '/upload' }),
    definition: { handler: uploadHandler }
  },
  {
    pattern: new URLPattern({ pathname: '/media/:id/original' }),
    definition: { handler: originalMediaHandler }
  },
  {
    pattern: new URLPattern({ pathname: '/media/:file' }),
    definition: { handler: mediaHandler }
  },
  ...viewRoutes.map(({ route, View }) => {
    const pathname = removeTrailingSlashes(route)

    return {
      pattern: new URLPattern({ pathname }),
      definition: {
        handler: viewHandler,
        View,
        apiScope: pathname === '/' ? 'Home' : pathname.slice(1)
      }
    }
  })
]

export function getRoute(
  requestUrl: string
): MatchedRoute | undefined {
  const url = new URL(requestUrl, 'http://localhost')

  url.pathname = removeTrailingSlashes(url.pathname)

  for (const { pattern, definition } of routes) {
    const match = pattern.exec(url)

    if (match) {
      return {
        ...definition,
        params: {
          ...match.pathname.groups,
          ...match.search.groups
        }
      }
    }
  }

  return undefined
}
