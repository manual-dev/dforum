import { getContext } from '#http'

import type { ActionFunction, ViewComponent } from './types.ts'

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

const apiFunctions = new Map<string, ActionFunction>()

export function getApiFunction(
  id: string
): ActionFunction | undefined {
  return apiFunctions.get(id)
}

function getApiHref(
  scope: string | undefined,
  handler: ActionFunction
): string {
  if (!scope || !handler.name) {
    throw new TypeError(
      'Form api functions need a name and a view scope.'
    )
  }

  const id = `${scope}/${handler.name}`

  apiFunctions.set(id, handler)

  return `/api?fn=${id}`
}

function escapeHTML(value: unknown): string {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

function renderChildren(children: unknown): string {
  if (Array.isArray(children)) {
    return children.map(renderChildren).join('')
  }

  if (children == null || typeof children === 'boolean') {
    return ''
  }

  if (typeof children === 'object' && html in children) {
    return (children as Record<symbol, string>)[html]
  }

  return escapeHTML(children)
}

export interface FragmentProps {
  children?: unknown
}

export function Fragment({ children }: FragmentProps): unknown {
  return children
}

export interface JsxProps extends Record<string, unknown> {
  children?: unknown
  key?: unknown
  ref?: unknown
  method?: unknown
  src?: string
  action?: unknown
}

export function jsx(
  type: string | typeof Fragment | ViewComponent,
  properties: JsxProps = {},
  key?: unknown
): unknown {
  const props: JsxProps = { ...properties, key }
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
    const View = type as ViewComponent

    if (View.stylesheet) {
      context.pageStylesheets?.add(View.stylesheet)
    }

    if (View.browserScript) {
      context.browserScripts?.add(View.browserScript)
    }

    if (View.assets) {
      for (const asset of View.assets) {
        context.preloadAssets?.set(asset.href, asset)
      }
    }

    return type(props)
  }

  if (type === 'img' && props.src?.startsWith('/static/')) {
    getContext().preloadAssets?.set(props.src, {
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

        return ` action="${escapeHTML(getApiHref(getContext().apiScope, value as ActionFunction))}"`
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

export function renderToString(node: unknown): string {
  return renderChildren(node)
}

export namespace JSX {
  export type Element = unknown
  export interface IntrinsicElements {
    [elemName: string]: JsxProps
  }
}
