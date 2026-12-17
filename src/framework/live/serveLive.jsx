import { WebSocket, WebSocketServer } from 'ws'

const subscribers = new Map()

function broadcast(clients, message) {
  for (const socket of clients) {
    if (socket.readyState === WebSocket.OPEN) {
      socket.send(message)
    }
  }
}

export function publish(topic) {
  const clients = subscribers.get(topic)

  if (clients) {
    broadcast(clients, topic)
  }
}

function removeTopic(socket, topic) {
  const clients = subscribers.get(topic)

  clients?.delete(socket)

  if (!clients?.size) {
    subscribers.delete(topic)
  }
}

function removeSubscriber(socket, topics) {
  for (const topic of topics) {
    removeTopic(socket, topic)
  }
}

function connect(socket) {
  let topics = new Set()

  socket.on('message', (data, binary) => {
    if (binary) {
      socket.close(1003)

      return
    }

    const next = new Set(data.toString().split(' ').filter(Boolean))

    for (const topic of topics.difference(next)) {
      removeTopic(socket, topic)
    }

    for (const topic of next.difference(topics)) {
      let clients = subscribers.get(topic)

      if (!clients) {
        clients = new Set()
        subscribers.set(topic, clients)
      }

      clients.add(socket)
    }

    topics = next
  })

  socket.once('close', () => removeSubscriber(socket, topics))
  socket.on('error', (error) => process.emitWarning(error))
}

function getRequestOrigin(request) {
  const protocol = request.headers['x-forwarded-proto']
  const host =
    request.headers['x-forwarded-host'] ?? request.headers.host

  if (!protocol || !host) {
    return undefined
  }

  return URL.parse(`${protocol}://${host}`)?.origin
}

export default function serveLive(server) {
  const sockets = new WebSocketServer({
    noServer: true,
    maxPayload: 8192
  })

  server.on('upgrade', (request, socket, head) => {
    const origin = request.headers.origin

    if (
      request.url !== '/_live' ||
      !origin ||
      origin !== getRequestOrigin(request)
    ) {
      socket.destroy()

      return
    }

    sockets.handleUpgrade(request, socket, head, (webSocket) => {
      connect(webSocket)
    })
  })

  server.once('close', () => sockets.close())
}
