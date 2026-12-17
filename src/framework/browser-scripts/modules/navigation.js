const serverPaths = new Set(['api', 'public', '_live'])

async function swapMain(event, url) {
  try {
    const response = await fetch(url, {
      signal: event.signal,
      headers: { Accept: 'text/html', 'App-Navigation': '1' }
    })

    if (
      (response.status !== 200 && response.status !== 404) ||
      response.headers.get('content-type')?.split(';')[0] !==
        'text/html'
    ) {
      throw new Error(`Could not load ${url.pathname}`)
    }

    const html = await response.text()
    const next = new DOMParser().parseFromString(html, 'text/html')
    const currentMain = document.querySelector('main')
    const nextMain = next.querySelector('main')

    if (!currentMain || !nextMain) {
      throw new Error(`Page has no main element: ${url.pathname}`)
    }

    currentMain.replaceWith(nextMain)
    document.title = next.title
  } catch {
    if (!event.signal.aborted) {
      location.reload()
    }
  }
}

function navigate(event) {
  const url = new URL(event.destination.url)
  const route = url.pathname.split('/')[1]

  if (
    !event.canIntercept ||
    event.hashChange ||
    event.downloadRequest !== null ||
    event.formData ||
    event.navigationType === 'reload' ||
    url.origin !== location.origin ||
    url.href === location.href ||
    serverPaths.has(route)
  ) {
    return
  }

  event.intercept({ handler: () => swapMain(event, url) })
}

window.navigation?.addEventListener('navigate', navigate)
