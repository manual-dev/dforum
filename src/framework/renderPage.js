export default function renderPage({
  url,
  router,
  documentTemplate,
  views
}) {
  const route = router(url)
  const viewName = route?.page ?? 'NotFound'

  return {
    status: route ? 200 : 404,
    html: documentTemplate.replace('<!-- view -->', views[viewName])
  }
}
