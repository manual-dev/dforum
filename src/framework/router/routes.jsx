import removeTrailingSlashes from './removeTrailingSlashes.jsx'

import appRoutes from '../../app/routes.jsx'
import NotFound from '../../app/views/NotFound/index.jsx'
import { handler as apiHandler } from '../api/index.jsx'
import {
  fileHandler,
  handler as viewHandler
} from '../views/index.jsx'

const viewRoutes = Object.fromEntries(
  Object.entries(appRoutes).map(([pathname, View]) => [
    pathname,
    {
      handler: viewHandler,
      View
    }
  ])
)

const routeDefinitions = {
  '/api?fn=:fn': { handler: apiHandler },
  '/api': { handler: apiHandler },
  '/public/file/:id': { handler: fileHandler },
  ...viewRoutes,
  '/*': {
    handler: viewHandler,
    View: NotFound
  }
}

export default Object.entries(routeDefinitions).map(
  ([route, definition]) => {
    const [pathname, search] = route.split('?')

    return {
      pattern: new URLPattern({
        pathname: removeTrailingSlashes(pathname),
        ...(search ? { search } : {})
      }),
      definition
    }
  }
)
