export default function createRouter(routes) {
  const entries = Object.entries(routes).map(
    ([pathname, handler]) => ({
      pattern: new URLPattern({ pathname: normalizePath(pathname) }),
      handler
    })
  )

  return function route(requestUrl) {
    const url = new URL(requestUrl, 'http://localhost')
    const pathname = normalizePath(url.pathname)

    for (const { pattern, handler } of entries) {
      if (pattern.test({ pathname })) {
        return handler
      }
    }
  }
}

const trailingSlashes = /\/+$/

function normalizePath(pathname) {
  return pathname.replace(trailingSlashes, '') || '/'
}
