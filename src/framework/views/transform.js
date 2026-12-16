const defaultFunctionExport =
  /export\s+default\s+function\s+([\w$]+)/u

export default function transformView({
  url,
  source,
  transformJavaScript,
  getBrowserScriptForView,
  getStylesheetForView
}) {
  const module = transformJavaScript(source)
  const stylesheet = getStylesheetForView(url)
  const stylesheets = stylesheet ? [stylesheet] : []
  const defaultFunction = source.match(defaultFunctionExport)?.[1]
  const browserScript = defaultFunction
    ? getBrowserScriptForView(url)
    : undefined
  const metadata = defaultFunction
    ? `${defaultFunction}.scripts = ${JSON.stringify(browserScript ? [browserScript.href] : [])};\n${defaultFunction}.stylesheets = ${JSON.stringify(stylesheets)};`
    : ''

  return {
    javascript: `${module.javascript}\n${metadata}`
  }
}
