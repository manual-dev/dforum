const browserScripts = new Map()

export function getBrowserScript(id) {
  return browserScripts.get(id)
}

export function registerBrowserScript(browserScript) {
  browserScripts.set(browserScript.id, browserScript)
}
