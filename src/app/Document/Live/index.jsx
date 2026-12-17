import { refresh } from './actions'
import { subscribe } from '#live'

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
