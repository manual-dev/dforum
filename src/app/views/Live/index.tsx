import { publish } from '#live'
import { subscribe } from '#live'

export const route = '/live'

function refresh() {
  publish('live-demo')
}

export default () => {
  subscribe('live-demo')

  return (
    <>
      <h1>live updates</h1>
      <p>
        open this page in two tabs, then send a refresh from either
        tab.
      </p>
      <p>this page rendered at {new Date().toISOString()}.</p>
      <form action={refresh}>
        <button>refresh all open tabs</button>
      </form>
    </>
  )
}
