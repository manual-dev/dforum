const reconnectDelay = 1000

let socket
let subscribed = ''
let connected = false

function connect() {
  const topics = document.documentElement.dataset.live ?? ''

  if (!topics || socket) {
    return
  }

  socket = new WebSocket('/_live')
  socket.addEventListener('open', () => {
    if (connected) {
      location.reload()

      return
    }

    connected = true
    socket.send(topics)
    subscribed = topics
  })

  socket.addEventListener('message', ({ data }) => {
    if (subscribed.split(' ').includes(data)) {
      location.reload()
    }
  })

  socket.addEventListener('close', () => {
    socket = undefined
    subscribed = ''
    setTimeout(connect, reconnectDelay)
  })
}

connect()
