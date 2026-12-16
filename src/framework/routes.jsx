import { stylesheets } from './nodeLoader.js'
import viewHandler from './view/createViewHandler.jsx'

function serveStylesheet(stylesheet) {
  return function handleStylesheet(_request, response) {
    response.writeHead(200, {
      'Cache-Control': 'public, max-age=31536000, immutable',
      'Content-Type': 'text/css; charset=utf-8'
    })

    response.end(stylesheet.content)
  }
}

const stylesheetRoutes = Object.fromEntries(
  [...stylesheets.values()]
    .filter(Boolean)
    .map((stylesheet) => [
      stylesheet.href,
      serveStylesheet(stylesheet)
    ])
)

export default {
  ...stylesheetRoutes,
  '/*': viewHandler
}
