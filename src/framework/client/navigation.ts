import * as morphdomModule from 'morphdom'

const morphdom: typeof morphdomModule.default.default =
  morphdomModule.default as unknown as typeof morphdomModule.default.default

const serverPaths = new Set([
  'api',
  'static',
  '_live',
  'upload',
  'media'
])
const clientScriptField = '_dforum_client'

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

function runPageScript(source, main, signal) {
  const script = document.createElement('script')

  script.async = false

  for (const { name, value } of source.attributes) {
    script.setAttribute(name, value)
  }

  return new Promise<void>((resolve, reject) => {
    script.addEventListener('load', () => resolve(), {
      once: true,
      signal
    })

    script.addEventListener(
      'error',
      () => reject(new Error(`Could not load ${script.src}`)),
      { once: true, signal }
    )

    signal.addEventListener(
      'abort',
      () => {
        script.remove()
        reject(signal.reason)
      },
      { once: true }
    )

    main.append(script)
  })
}

async function morphDocument({ response, signal, preservePosition }) {
  signal.throwIfAborted()

  const html = await response.text()

  signal.throwIfAborted()

  const next = new DOMParser().parseFromString(html, 'text/html')
  const pageScripts = [
    ...next.querySelectorAll<HTMLScriptElement>(
      'main script[type="module"][src]'
    )
  ]
  const currentScripts = new Set(
    [
      ...document.querySelectorAll<HTMLScriptElement>(
        'main script[type="module"][src]'
      )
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

function enableClientMarks() {
  if (!window.navigation) {
    return
  }

  for (const field of document.querySelectorAll<HTMLInputElement>(
    `input[name="${clientScriptField}"]`
  )) {
    field.disabled = false
  }
}

export function refresh() {
  return window.navigation?.reload().finished
}

async function visit(event, url, preservePosition, background) {
  try {
    const response = await fetch(url, {
      signal: event.signal,
      mode: 'same-origin',
      redirect: 'manual',
      headers: { 'Accept': 'text/html', 'App-Navigation': '1' }
    })

    if (
      (response.status !== 200 && response.status !== 404) ||
      response.headers.get('content-type')?.split(';')[0] !==
        'text/html'
    ) {
      throw new Error(`Could not load ${url.pathname}`)
    }

    await morphDocument({
      response,
      signal: event.signal,
      preservePosition
    })
  } catch (error) {
    if (background || event.signal.aborted) {
      throw error
    }

    location.reload()
  }
}

function navigate(event) {
  const url = new URL(event.destination.url)
  const background = event.navigationType === 'reload'

  if (
    !event.canIntercept ||
    event.hashChange ||
    event.downloadRequest !== null ||
    url.origin !== location.origin ||
    event.formData ||
    serverPaths.has(url.pathname.split('/')[1])
  ) {
    return
  }

  const preservePosition =
    background ||
    (event.navigationType !== 'traverse' &&
      url.pathname === location.pathname &&
      !url.hash)
  const reset = preservePosition ? 'manual' : 'after-transition'

  event.intercept({
    scroll: reset,
    focusReset: reset,
    handler: () => visit(event, url, preservePosition, background)
  })
}

window.navigation?.addEventListener('navigate', navigate)
window.navigation?.addEventListener(
  'navigatesuccess',
  enableClientMarks
)

enableClientMarks()
