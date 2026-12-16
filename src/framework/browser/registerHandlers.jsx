const handlers = Object.create(null)
const bindings = new WeakMap()
const renderers = new Set()

let visibility

function dispose(cleanup) {
  if (typeof cleanup === 'function') {
    cleanup()
  }
}

function bindEffect(element, name, handler, signal) {
  let cleanup

  element.addEventListener(
    name,
    (event) => {
      const previous = cleanup

      cleanup = undefined
      dispose(previous)
      cleanup = handler.call(element, event)
    },
    { once: name === 'connect', signal }
  )

  signal.addEventListener('abort', () => dispose(cleanup), {
    once: true
  })

  element.dispatchEvent(new Event(name))
}

function attach(element) {
  const marker = element.getAttribute('data-on')

  if (!element.isConnected || !marker) {
    return
  }

  let onconnect
  let onrender
  const controller = bindings.get(element) ?? new AbortController()
  const { signal } = controller

  bindings.set(element, controller)

  for (const binding of marker.split(' ')) {
    const [event, id] = binding.split(':')
    const handler = handlers[id]

    if (typeof handler !== 'function') {
      continue
    }

    if (event === 'connect') {
      onconnect = handler
      continue
    }

    if (event === 'render') {
      onrender = handler
      continue
    }

    element.addEventListener(event, handler, { signal })

    if (event === 'visible') {
      visibility ??= new IntersectionObserver((entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.target.isConnected) {
            entry.target.dispatchEvent(
              new CustomEvent('visible', { detail: entry })
            )
          }
        }
      })

      visibility.observe(element)
    }
  }

  if (onconnect) {
    bindEffect(element, 'connect', onconnect, signal)
  }

  if (onrender) {
    renderers.add(element)
    bindEffect(element, 'render', onrender, signal)
  }
}

function collectBindings(nodes, elements) {
  for (const node of nodes) {
    if (!(node instanceof Element)) {
      continue
    }

    if (node.hasAttribute('data-on')) {
      elements.add(node)
    }

    node
      .querySelectorAll('[data-on]')
      .forEach((element) => elements.add(element))
  }
}

function updateBindings(records) {
  const removed = new Set()
  const added = new Set()

  for (const record of records) {
    if (
      record.type === 'attributes' &&
      record.target instanceof Element
    ) {
      removed.add(record.target)
      added.add(record.target)
    } else {
      collectBindings(record.removedNodes, removed)
      collectBindings(record.addedNodes, added)
    }
  }

  for (const element of removed) {
    const controller = bindings.get(element)

    if (controller) {
      visibility?.unobserve(element)
      renderers.delete(element)
      element.dispatchEvent(new Event('disconnect'))
      controller.abort()
      bindings.delete(element)
    }
  }

  added.forEach(attach)

  return added
}

const mutations = new MutationObserver(updateBindings)

export function register(methods) {
  updateBindings(mutations.takeRecords())
  Object.assign(handlers, methods)
  mutations.observe(document, {
    childList: true,
    subtree: true,
    attributeFilter: ['data-on']
  })

  document
    .querySelectorAll('[data-on]')
    .forEach((element) => attach(element))
}

export function afterMorph() {
  const added = updateBindings(mutations.takeRecords())

  for (const element of renderers) {
    if (element.isConnected && !added.has(element)) {
      element.dispatchEvent(new Event('render'))
    }
  }
}
