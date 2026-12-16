import appRoutes from '../../app/routes.jsx'
import {
  scriptHandler,
  stylesheetHandler,
  viewHandler
} from '../handlers/index.jsx'
import { NotFound } from '../views/index.jsx'

const viewRoutes = Object.fromEntries(
  Object.entries(appRoutes).map(([pathname, route]) => [
    pathname,
    {
      handler: viewHandler,
      View: route,
      scripts: route.scripts,
      styles: route.stylesheets
    }
  ])
)

export default {
  '/public/stylesheet?id=:id': { handler: stylesheetHandler },
  '/public/script?id=:id': { handler: scriptHandler },
  ...viewRoutes,
  '/*': {
    handler: viewHandler,
    View: NotFound,
    scripts: [],
    styles: []
  }
}
