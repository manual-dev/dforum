import { sql } from '#database'
import { getContext } from '#http'

function getRows() {
  return sql.all`
    SELECT id, message, created_at
    FROM database_examples
    ORDER BY id DESC
  `
}

function addRow({ data }) {
  void sql.run`
    INSERT INTO database_examples (message)
    VALUES (${data.message})
  `

  const { response } = getContext()

  response.writeHead(303, { Location: '/database/run' })
  response.end()
}

export default function Run() {
  const rows = getRows()

  return (
    <>
      <p>
        <a href='/database'>← database</a>
      </p>
      <h1>sql.run and a form</h1>
      <p>the form inserts a row, then redirects back to this list.</p>
      <form
        action={addRow}
        method='post'
      >
        <label>
          message
          <input
            name='message'
            required
          />
        </label>
        <button>add row</button>
      </form>
      <h2>rows</h2>
      <ol>
        {rows.map((row) => (
          <li key={row.id}>
            {row.message} <small>· {row.created_at}</small>
          </li>
        ))}
      </ol>
    </>
  )
}
