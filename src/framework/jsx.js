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

export const Fragment = Symbol('Fragment')

export function jsx(type, properties = {}, ...children) {
  const props = properties ?? {}
  const elementProperties = children.length
    ? {
        ...props,
        children: children.length === 1 ? children[0] : children
      }
    : props

  if (type === Fragment) {
    return { [html]: renderChildren(elementProperties.children) }
  }

  if (typeof type === 'function') {
    return type(elementProperties)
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
