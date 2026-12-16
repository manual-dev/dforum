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

  delete elementProperties.key

  if (typeof type === 'function') {
    return type(elementProperties)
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
        !name.startsWith('on') &&
        value != null &&
        value !== false
    )
    .map(([name, value]) => {
      const attributeName =
        name === 'className'
          ? 'class'
          : name === 'htmlFor'
            ? 'for'
            : name

      return value === true
        ? ` ${attributeName}`
        : ` ${attributeName}="${escapeHTML(value)}"`
    })
    .join('')

  const openingTag = `<${type}${attributes}>`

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
