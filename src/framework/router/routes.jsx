import removeTrailingSlashes from './removeTrailingSlashes.jsx'

import appRoutes from '../../app/routes.jsx'
import { handler as actionsHandler } from '../actions/index.jsx'
import {
  getBuiltinBrowserScripts,
  handler as browserScriptHandler
} from '../browser-scripts/index.jsx'
import { handler as stylesheetHandler } from '../stylesheets/index.jsx'
import {
  getView,
  handler as viewHandler,
  registerView
} from '../views/index.jsx'

for (const [pathname, View] of Object.entries(appRoutes)) {
  registerView(pathname, View)
}

const builtinBrowserScripts = getBuiltinBrowserScripts().map(
  (browserScript) => browserScript.href
)

const viewRoutes = Object.fromEntries(
  Object.entries(appRoutes).map(([pathname, View]) => [
    pathname,
    {
      handler: viewHandler,
      View: getView(pathname),
      browserScripts: [
        ...builtinBrowserScripts,
        ...View.browserScripts
      ],
      styles: View.stylesheets
    }
  ])
)

const routeDefinitions = {
  '/api?fn=:fn': { handler: actionsHandler },
  '/api': { handler: actionsHandler },
  '/public/stylesheet?id=:id': { handler: stylesheetHandler },
  '/public/script?id=:id': { handler: browserScriptHandler },
  ...viewRoutes,
  '/*': {
    handler: viewHandler,
    View: getView(),
    browserScripts: builtinBrowserScripts,
    styles: []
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
