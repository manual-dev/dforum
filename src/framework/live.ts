import { getContext } from './context.ts'

import type { LiveConnection } from './types.ts'

const subscribers = new Map<string, Set<(message: string) => void>>()
const invalidTopic = /[\s\0]/u

function removeSubscriber(
  subscribers: Map<string, Set<(message: string) => void>>,
  topic: string,
  send: (message: string) => void
): void {
  const clients = subscribers.get(topic)

  clients?.delete(send)

  if (!clients?.size) {
    subscribers.delete(topic)
  }
}

export function subscribe(topic: string): void {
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

export function publish(topic: string): void {
  const clients = subscribers.get(topic)

  if (!clients) {
    return
  }

  for (const send of clients) {
    send(topic)
  }
}

export function createLiveConnection(
  send: (message: string) => void
): LiveConnection {
  let topics = new Set<string>()

  return {
    update(message: string) {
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
