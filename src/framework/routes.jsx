import stylesheetHandler from './handlers/stylesheetHandler.jsx'
import viewHandler from './handlers/viewHandler.jsx'
import { stylesheets } from './nodeLoader.js'

import NotFound from '../app/Document/NotFound/index.jsx'
import appRoutes from '../app/routes.jsx'

const documentStylesheet = new URL(
  '../app/Document/style.css',
  import.meta.url
).href

function viewStyles(View) {
  const pageStylesheet = new URL(
    `../app/Document/${View.name}/style.css`,
    import.meta.url
  ).href

  return [
    stylesheets.get(documentStylesheet)?.href,
    stylesheets.get(pageStylesheet)?.href
  ].filter(Boolean)
}

const viewRoutes = Object.fromEntries(
  Object.entries(appRoutes).map(([pathname, View]) => [
    pathname,
    {
      handler: viewHandler,
      View,
      status: 200,
      styles: viewStyles(View)
    }
  ])
)

export default {
  ...viewRoutes,
  '/public/stylesheet?id=:id': { handler: stylesheetHandler },
  '/*': {
    handler: viewHandler,
    View: NotFound,
    status: 404,
    styles: viewStyles(NotFound)
  }
}
