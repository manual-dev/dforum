import { db } from '#database'
import { publish, subscribe } from '#live'

import Button from '../Button/index.tsx'

export const route = '/database/run'

function getRows() {
  return db!
    .query(
      `
    SELECT id, message, created_at
    FROM database_examples
    ORDER BY id DESC
  `
    )
    .all() as { id: number; message: string; created_at: string }[]
}

function addRow({ data }) {
  db!
    .query(
      `
    INSERT INTO database_examples (message)
    VALUES (?)
  `
    )
    .run(data.message)

  publish('database')
}

export default () => {
  const rows = getRows()

  subscribe('database')

  return (
    <>
      <p>
        <a href='/database'>← database</a>

        <Button />
      </p>
      <h1>bun sqlite with a form</h1>
      <p>the form inserts a row, then redirects back to this list.</p>
      <form action={addRow}>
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
