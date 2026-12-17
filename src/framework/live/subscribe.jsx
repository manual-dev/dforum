import { getContext } from '#http'

const invalidTopic = /[\s\0]/u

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
