import { transformBrowserScript } from '../scripts/index.jsx'
import { transformStylesheet } from '../stylesheets/index.jsx'

const stylesheetImport =
  /(?:from\s*|import\s*)['"]([^'"]+\.css)['"]/gu
const defaultFunctionExport =
  /export\s+default\s+function\s+([\w$]+)/u

export default function transformView({
  url,
  source,
  transformJavaScript
}) {
  const hrefs = [...source.matchAll(stylesheetImport)]
    .map(([, specifier]) => {
      const stylesheetUrl = new URL(specifier, url).href

      return transformStylesheet(stylesheetUrl).stylesheet?.href
    })
    .filter(Boolean)

  const module = transformJavaScript(source)
  const defaultFunction = source.match(defaultFunctionExport)?.[1]
  const browserScript = defaultFunction
    ? transformBrowserScript(url)
    : undefined
  const metadata = defaultFunction
    ? `${defaultFunction}.scripts = ${JSON.stringify(browserScript ? [browserScript.href] : [])};\n${defaultFunction}.stylesheets = ${JSON.stringify(hrefs)};`
    : ''

  return {
    javascript: `${module.javascript}\n${metadata}`
  }
}
