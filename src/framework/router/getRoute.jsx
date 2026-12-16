import removeTrailingSlashes from './removeTrailingSlashes.jsx'
import routes from './routes.jsx'

export function getRoute(requestUrl) {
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
}
