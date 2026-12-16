import appRoutes from '../../app/routes.jsx'
import { stylesheetHandler, viewHandler } from '../handlers/index.jsx'
import { getViewStyles } from '../stylesheets/index.jsx'

const viewRoutes = Object.fromEntries(
  Object.entries(appRoutes).map(([pathname, route]) => [
    pathname,
    {
      handler: viewHandler,
      ...route,
      styles: getViewStyles(route.View)
    }
  ])
)

export default {
  '/public/stylesheet?id=:id': { handler: stylesheetHandler },
  ...viewRoutes
}
