import appRoutes from '../../app/routes.jsx'
import { stylesheetHandler, viewHandler } from '../handlers/index.jsx'
import { NotFound } from '../views/index.jsx'

const viewRoutes = Object.fromEntries(
  Object.entries(appRoutes).map(([pathname, route]) => [
    pathname,
    {
      handler: viewHandler,
      View: route,
      styles: route.stylesheets
    }
  ])
)

export default {
  '/public/stylesheet?id=:id': { handler: stylesheetHandler },
  ...viewRoutes,
  '/*': {
    handler: viewHandler,
    View: NotFound,
    styles: []
  }
}
