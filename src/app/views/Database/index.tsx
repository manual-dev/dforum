import { db } from '#database'

export const route = '/database'

export default () => {
  const { version } = db!
    .query('SELECT sqlite_version() AS version')
    .get() as {
    version: string
  }

  return (
    <>
      <h1>database</h1>
      <button>outside</button>
      <p>sqlite version: {version}</p>

      <p>
        <a href='/'>show home</a>
      </p>

      <p>
        <a href='/database/rows'>show rows from a query</a>
      </p>
      <p>
        <a href='/database/run'>try a query with a form</a>
      </p>
    </>
  )
}
