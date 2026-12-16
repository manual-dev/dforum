import { stylesheets } from '../nodeLoader.js'

const documentStylesheet = new URL(
  '../../app/Document/style.css',
  import.meta.url
).href

export default function getViewStyles(View) {
  const pageStylesheet = new URL(
    `../../app/Document/${View.name}/style.css`,
    import.meta.url
  ).href

  return [
    stylesheets.get(documentStylesheet)?.href,
    stylesheets.get(pageStylesheet)?.href
  ].filter(Boolean)
}
