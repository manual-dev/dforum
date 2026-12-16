import getPagePath from './getPagePath.jsx'

export default function createRouter(routes) {
  const entries = Object.entries(routes).map(([pathname, page]) => ({
    pattern: new URLPattern({
      pathname: getPagePath({ pathname })
    }),
    page
  }))

  return function match(url) {
    const pathname = getPagePath(url)

    for (const { pattern, page } of entries) {
      const result = pattern.exec({ pathname })

      if (result) {
        return {
          url,
          page,
          route: pattern.pathname,
          params: result.pathname.groups
        }
      }
    }
  }
}
