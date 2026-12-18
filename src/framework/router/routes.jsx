import removeTrailingSlashes from './removeTrailingSlashes.jsx'

import appRoutes from '../../app/routes.jsx'
import { handler as apiHandler } from '../api/index.jsx'
import { handler as assetHandler } from '../assets/index.jsx'
import { handler as browserScriptHandler } from '../browser-scripts/index.jsx'
import { handler as stylesheetHandler } from '../stylesheets/index.jsx'
import {
  getView,
  handler as viewHandler,
  registerView
} from '../views/index.jsx'

for (const [pathname, View] of Object.entries(appRoutes)) {
  registerView(pathname, View)
}

const notFoundView = getView()

const viewRoutes = Object.fromEntries(
  Object.entries(appRoutes).map(([pathname, View]) => [
    pathname,
    {
      handler: viewHandler,
      View: getView(pathname),
      styles: View.stylesheet ? [View.stylesheet] : []
    }
  ])
)

const routeDefinitions = {
  '/api?fn=:fn': { handler: apiHandler },
  '/api': { handler: apiHandler },
  '/public/file/:id': { handler: assetHandler },
  '/public/stylesheet?id=:id': { handler: stylesheetHandler },
  '/public/script/:id.js': { handler: browserScriptHandler },
  ...viewRoutes,
  '/*': {
    handler: viewHandler,
    View: notFoundView,
    styles: notFoundView.stylesheet ? [notFoundView.stylesheet] : []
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
