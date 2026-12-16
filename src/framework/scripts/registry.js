const scripts = new Map()

export function getScript(id) {
  return scripts.get(id)
}

export function registerScript(script) {
  scripts.set(script.id, script)
}
