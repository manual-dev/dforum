export default function renderPage({
  pathname,
  routes,
  documentTemplate,
  views
}) {
  const hasRoute = Object.hasOwn(routes, pathname)
  const viewName = routes[pathname] ?? 'NotFound'

  return {
    status: hasRoute ? 200 : 404,
    html: documentTemplate.replace('<!-- view -->', views[viewName])
  }
}
