import { getContext } from '#http'

import { getApiHref } from '../api/index.jsx'

const html = Symbol.for('dforum.html')

const voidElements = new Set([
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'link',
  'meta',
  'param',
  'source',
  'track',
  'wbr'
])

export function Fragment({ children }) {
  return children
}

export function jsx(type, properties = {}, key) {
  const elementProperties = { ...properties, key }
  const actionForm =
    type === 'form' && typeof elementProperties.action === 'function'

  delete elementProperties.key

  if (type === 'form' && elementProperties.method == null) {
    elementProperties.method = 'post'
  }

  if (typeof type === 'function') {
    if (type.stylesheet) {
      getContext().pageStylesheets.add(type.stylesheet)
    }

    if (type.browserScript) {
      getContext().browserScripts.add(type.browserScript)
    }

    if (type.assets) {
      for (const asset of type.assets) {
        getContext().preloadAssets.set(asset.href, asset)
      }
    }

    return type(elementProperties)
  }

  if (
    type === 'img' &&
    elementProperties.src?.startsWith('/public/file/')
  ) {
    getContext().preloadAssets.set(elementProperties.src, {
      href: elementProperties.src,
      as: 'image'
    })
  }

  if (type === Fragment) {
    return elementProperties.children
  }

  const attributes = Object.entries(elementProperties)
    .filter(
      ([name, value]) =>
        name !== 'children' &&
        name !== 'key' &&
        name !== 'ref' &&
        value != null &&
        value !== false
    )
    .map(([name, value]) => {
      if (name === 'action' && typeof value === 'function') {
        if (type !== 'form') {
          throw new TypeError(
            'form action requires a named function inside the view.'
          )
        }

        const { apiScope } = getContext()

        return ` action="${escapeHTML(getApiHref(apiScope, value))}"`
      }

      return value === true
        ? ` ${name}`
        : ` ${name}="${escapeHTML(value)}"`
    })
    .join('')

  const openingTag = `<${type}${attributes}>`
  const actionMarker = actionForm
    ? '<input type="hidden" name="_dforum_client" value="1" disabled>'
    : ''

  return {
    [html]: voidElements.has(type)
      ? openingTag
      : `${openingTag}${actionMarker}${renderChildren(elementProperties.children)}</${type}>`
  }
}

export function renderToString(node) {
  return renderChildren(node)
}

function renderChildren(children) {
  if (Array.isArray(children)) {
    return children.map(renderChildren).join('')
  }

  if (children == null || typeof children === 'boolean') {
    return ''
  }

  if (typeof children === 'object' && html in children) {
    return children[html]
  }

  return escapeHTML(children)
}

function escapeHTML(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}
