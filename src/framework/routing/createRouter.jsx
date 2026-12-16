export default function createRouter(routes) {
  const entries = Object.entries(routes).map(
    ([pathname, handler]) => ({
      pattern: new URLPattern({ pathname }),
      handler
    })
  )

  return function route(url) {
    for (const { pattern, handler } of entries) {
      if (pattern.test(url)) {
        return handler
      }
    }
  }
}
