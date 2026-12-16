const scripts = new Map()
const browserModules = new Map()

export function getScript(id) {
  return scripts.get(id)
}

export function registerScript(script) {
  scripts.set(script.id, script)
}

export function getBrowserModule(file) {
  return browserModules.get(file)
}

export function registerBrowserModule(file, source) {
  browserModules.set(file, source)
}
