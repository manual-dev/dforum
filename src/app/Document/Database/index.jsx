import { sql } from '#database'

export default function Database() {
  const { version } = sql.get`SELECT sqlite_version() AS version`

  return (
    <>
      <h1>database</h1>
      <p>sqlite version: {version}</p>
      <p>
        <a href='/database/rows'>show rows from a query</a>
      </p>
      <p>
        <a href='/database/run'>try sql.run with a form</a>
      </p>
    </>
  )
}
