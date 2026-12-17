import { getContext } from '#http'
import { publish } from '#live'

export function refresh() {
  publish('live-demo')

  const { response } = getContext()

  response.end()
}
