import { getContext } from '#http'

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

const apiFunctions = new Map()

export function getApiFunction(id) {
  return apiFunctions.get(id)
}

function getApiHref(scope, handler) {
  if (!scope || !handler.name) {
    throw new TypeError(
      'Form api functions need a name and a view scope.'
    )
  }

  const id = `${scope}/${handler.name}`

  apiFunctions.set(id, handler)

  return `/api?fn=${id}`
}

function escapeHTML(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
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

export function Fragment({ children }) {
  return children
}

export function jsx(type, properties = {}, key) {
  const props = { ...properties, key }
  const actionForm =
    type === 'form' && typeof props.action === 'function'

  delete props.key

  if (type === 'form' && props.method == null) {
    props.method = 'post'
  }

  if (type === Fragment) {
    return props.children
  }

  if (typeof type === 'function') {
    const context = getContext()

    if (type.stylesheet) {
      context.pageStylesheets.add(type.stylesheet)
    }

    if (type.browserScript) {
      context.browserScripts.add(type.browserScript)
    }

    if (type.assets) {
      for (const asset of type.assets) {
        context.preloadAssets.set(asset.href, asset)
      }
    }

    return type(props)
  }

  if (type === 'img' && props.src?.startsWith('/public/file/')) {
    getContext().preloadAssets.set(props.src, {
      href: props.src,
      as: 'image'
    })
  }

  const attributes = Object.entries(props)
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

        return ` action="${escapeHTML(getApiHref(getContext().apiScope, value))}"`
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
      : `${openingTag}${actionMarker}${renderChildren(props.children)}</${type}>`
  }
}

export { jsx as jsxs }

export function renderToString(node) {
  return renderChildren(node)
}
