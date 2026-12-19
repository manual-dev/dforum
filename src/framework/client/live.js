import { refresh } from './navigation.js'

const socket = new WebSocket('/_live')
const localHosts = new Set(['localhost', '127.0.0.1', '[::1]'])
const isLocal = localHosts.has(location.hostname)

let reloadTimer

function syncSubscriptions() {
  if (socket.readyState !== WebSocket.OPEN) {
    return
  }

  const topics = (document.documentElement.dataset.live ?? '')
    .split(' ')
    .filter(Boolean)

  if (isLocal) {
    topics.push('__dev')
  }

  socket.send(topics.join(' '))
}

socket.addEventListener('open', syncSubscriptions)
socket.addEventListener('message', (event) => {
  clearTimeout(reloadTimer)

  const jitter = Math.random() * 150

  if (event.data === '__dev') {
    reloadTimer = setTimeout(() => {
      location.reload()
    }, jitter)

    return
  }

  reloadTimer = setTimeout(() => {
    Promise.resolve(refresh()).catch(() => {})
  }, jitter)
})

window.navigation?.addEventListener(
  'navigatesuccess',
  syncSubscriptions
)
