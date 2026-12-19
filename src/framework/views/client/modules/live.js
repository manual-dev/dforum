import { refresh } from './navigation.js'

const socket = new WebSocket('/_live')

let reloadTimer

function syncSubscriptions() {
  if (socket.readyState === WebSocket.OPEN) {
    socket.send(document.documentElement.dataset.live ?? '')
  }
}

socket.addEventListener('open', syncSubscriptions)
socket.addEventListener('message', () => {
  clearTimeout(reloadTimer)
  reloadTimer = setTimeout(() => {
    Promise.resolve(refresh()).catch(() => {})
  }, 200)
})

window.navigation?.addEventListener(
  'navigatesuccess',
  syncSubscriptions
)
