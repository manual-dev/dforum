import morphDocument from './morphDocument.js'

const serverPaths = new Set(['api', 'public', '_live'])
const clientScriptField = '_dforum_client'

function enableClientMarks() {
  if (!window.navigation) {
    return
  }

  for (const field of document.querySelectorAll(
    `input[name="${clientScriptField}"]`
  )) {
    field.disabled = false
  }
}

export function refresh() {
  if (!window.navigation) {
    return
  }

  return window.navigation.reload().finished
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
    url.origin !== location.origin
  ) {
    return
  }

  if (event.formData || serverPaths.has(url.pathname.split('/')[1])) {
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
