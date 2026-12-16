const stylesheets = new Map()

export function getStylesheet(id) {
  return stylesheets.get(id)
}

export function registerStylesheet(stylesheet) {
  stylesheets.set(stylesheet.id, stylesheet)
}
