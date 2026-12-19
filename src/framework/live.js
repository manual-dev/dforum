import { getContext } from '#http'

const subscribers = new Map()
const invalidTopic = /[\s\0]/u

function removeSubscriber(subscribers, topic, send) {
  const clients = subscribers.get(topic)

  clients?.delete(send)

  if (!clients?.size) {
    subscribers.delete(topic)
  }
}

export function subscribe(topic) {
  const topics = getContext().subscriptions

  if (!topics) {
    throw new Error('Subscribe while rendering a view.')
  }

  if (!topic || invalidTopic.test(topic)) {
    throw new TypeError(
      'Expected a nonempty topic without whitespace or null characters.'
    )
  }

  topics.add(topic)
}

export function publish(topic) {
  const clients = subscribers.get(topic)

  if (!clients) {
    return
  }

  for (const send of clients) {
    send(topic)
  }
}

export function createLiveConnection(send) {
  let topics = new Set()

  return {
    update(message) {
      const next = new Set(message.split(' ').filter(Boolean))

      for (const topic of topics) {
        if (!next.has(topic)) {
          removeSubscriber(subscribers, topic, send)
        }
      }

      for (const topic of next) {
        if (!topics.has(topic)) {
          let clients = subscribers.get(topic)

          if (!clients) {
            clients = new Set()
            subscribers.set(topic, clients)
          }

          clients.add(send)
        }
      }

      topics = next
    },
    close() {
      for (const topic of topics) {
        removeSubscriber(subscribers, topic, send)
      }
    }
  }
}
