const html = Symbol.for('dforum.html')
const eventAttribute = /^on[a-z]/i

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

  delete elementProperties.key

  if (typeof type === 'function') {
    return type(elementProperties)
  }

  if (type === Fragment) {
    return elementProperties.children
  }

  const events = []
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
      if (eventAttribute.test(name)) {
        if (
          typeof value !== 'object' ||
          typeof value.id !== 'string'
        ) {
          throw new TypeError(
            `${name} requires a handler exported by the view's browser module.`
          )
        }

        events.push(`${name.slice(2).toLowerCase()}:${value.id}`)

        return ''
      }

      return value === true
        ? ` ${name}`
        : ` ${name}="${escapeHTML(value)}"`
    })
    .join('')

  const eventHandlers = events.length
    ? ` data-on="${escapeHTML(events.join(' '))}"`
    : ''

  const openingTag = `<${type}${attributes}${eventHandlers}>`

  return {
    [html]: voidElements.has(type)
      ? openingTag
      : `${openingTag}${renderChildren(elementProperties.children)}</${type}>`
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
