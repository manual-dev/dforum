export default function createRouter(routes) {
  const entries = Object.entries(routes).map(
    ([route, definition]) => {
      const [pathname, search] = route.split('?')

      return {
        pattern: new URLPattern({
          pathname: normalizePath(pathname),
          ...(search ? { search } : {})
        }),
        definition
      }
    }
  )

  return function route(requestUrl) {
    const url = new URL(requestUrl, 'http://localhost')

    url.pathname = normalizePath(url.pathname)

    for (const { pattern, definition } of entries) {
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
}

const trailingSlashes = /\/+$/

function normalizePath(pathname) {
  return pathname.replace(trailingSlashes, '') || '/'
}
