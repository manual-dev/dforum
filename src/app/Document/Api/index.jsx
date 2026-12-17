import { sql } from '#database'
import { getContext } from '#http'
import css from './style'

function echo({ data }) {
  const { response } = getContext()
  const { version } = sql.get`SELECT sqlite_version() AS version`

  response.writeHead(200, {
    'Content-Type': 'application/json; charset=utf-8'
  })

  response.end(
    JSON.stringify({ message: data.message, sqliteVersion: version })
  )
}

export default function Api() {
  return (
    <>
      <h1>try an api function</h1>
      <p>submit this form to see the api response</p>
      <form
        action={echo}
        method='post'
        class={css.form}
      >
        <label>
          message
          <input
            name='message'
            required
          />
        </label>
        <button>send</button>
      </form>
    </>
  )
}
