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
      if (name === 'action' && typeof value === 'function') {
        if (type !== 'form') {
          throw new TypeError(
            'form action requires a named function inside the view.'
          )
        }

        const { apiScope } = getContext()

        return ` action="${escapeHTML(getApiHref(apiScope, value))}"`
      }

      if (name.startsWith('on')) {
        if (typeof value !== 'function' || !value.name) {
          throw new TypeError(
            `${name} requires a named function in the view module.`
          )
        }

        const context = getContext()

        context.browserHandlers.add(value.name)
        events.push(
          `${name.slice(2).toLowerCase()}:${context.browserScope}/${value.name}`
        )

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
