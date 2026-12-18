import { refresh } from './navigation.js'

const socket = new WebSocket('/_live')

function syncSubscriptions() {
  if (socket.readyState === WebSocket.OPEN) {
    socket.send(document.documentElement.dataset.live ?? '')
  }
}

socket.addEventListener('open', syncSubscriptions)
socket.addEventListener('message', () => {
  Promise.resolve(refresh()).catch(() => {})
})

window.navigation?.addEventListener(
  'navigatesuccess',
  syncSubscriptions
)
