import morphdom from 'morphdom'

function isPageScript(node) {
  return (
    node instanceof HTMLScriptElement &&
    node.type === 'module' &&
    node.src &&
    node.closest('main')
  )
}

function getNodeKey(node) {
  if (
    node instanceof HTMLScriptElement &&
    node.type === 'module' &&
    node.src
  ) {
    return node.src
  }

  return node instanceof Element ? node.id || undefined : undefined
}

function scriptLoaded({ signal, resolve, onAbort }) {
  signal.removeEventListener('abort', onAbort)
  resolve()
}

function scriptFailed({ script, signal, reject, onAbort }) {
  signal.removeEventListener('abort', onAbort)
  reject(new Error(`Could not load ${script.src}`))
}

function scriptAborted({ script, reject, signal }) {
  script.remove()
  reject(signal.reason)
}

function runPageScript(source, main, signal) {
  const script = document.createElement('script')

  script.async = false

  for (const { name, value } of source.attributes) {
    script.setAttribute(name, value)
  }

  return new Promise((resolve, reject) => {
    const state = { script, signal, resolve, reject }
    const onAbort = scriptAborted.bind(null, state)

    state.onAbort = onAbort

    script.addEventListener('load', scriptLoaded.bind(null, state), {
      once: true
    })

    script.addEventListener('error', scriptFailed.bind(null, state), {
      once: true
    })

    signal.addEventListener('abort', onAbort, { once: true })
    main.append(script)
  })
}

export default async function morphDocument({
  response,
  signal,
  preservePosition
}) {
  signal.throwIfAborted()

  const html = await response.text()

  signal.throwIfAborted()

  const next = new DOMParser().parseFromString(html, 'text/html')
  const pageScripts = [
    ...next.querySelectorAll('main script[type="module"][src]')
  ]
  const currentScripts = new Set(
    [
      ...document.querySelectorAll('main script[type="module"][src]')
    ].map((script) => script.src)
  )
  const scriptsToRun = pageScripts.filter(
    (script) => !currentScripts.has(script.src)
  )

  morphdom(document.documentElement, next.documentElement, {
    getNodeKey,
    onBeforeNodeAdded: (node) => (isPageScript(node) ? false : node),
    onBeforeElUpdated: (current, nextNode) =>
      !current.isEqualNode(nextNode) && !isPageScript(current)
  })

  const main = document.querySelector('main')

  if (main) {
    for (const script of scriptsToRun) {
      signal.throwIfAborted()
      await runPageScript(script, main, signal)
    }
  }

  if (!preservePosition) {
    document.querySelector('main')?.focus({ preventScroll: true })
  }
}
