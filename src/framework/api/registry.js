const apiFunctions = new Map()

export function getApiHref(scope, handler) {
  if (!scope || !handler.name) {
    throw new TypeError(
      'Form api functions need a name and a view scope.'
    )
  }

  const id = `${scope}/${handler.name}`

  apiFunctions.set(id, handler)

  return `/api?fn=${id}`
}

export function getApiFunction(id) {
  return apiFunctions.get(id)
}
