import { getContext } from '#http'
import { publish } from '#live'
import { subscribe } from '#live'

function refresh() {
  publish('live-demo')

  const { response } = getContext()

  response.end()
}

export default function Live() {
  subscribe('live-demo')

  return (
    <>
      <h1>live updates</h1>
      <p>
        open this page in two tabs, then send a refresh from either
        tab.
      </p>
      <p>this page rendered at {new Date().toLocaleTimeString()}.</p>
      <form
        action={refresh}
        method='post'
      >
        <button>refresh all open tabs</button>
      </form>
    </>
  )
}
