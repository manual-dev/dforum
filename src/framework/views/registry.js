import NotFound from './builtin/NotFound/index.jsx'

const views = new Map()

export function getView(id) {
  return views.get(id) ?? NotFound
}

export function registerView(id, View) {
  views.set(id, View)
}
