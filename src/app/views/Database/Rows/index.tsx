import { db } from '#database'

export const route = '/database/rows'

export default () => {
  const rows = db!
    .query(
      `
    SELECT name, type, ncol
    FROM pragma_table_list
    WHERE schema = 'main'
    ORDER BY name
  `
    )
    .all() as { name: string; type: string; ncol: number }[]

  return (
    <>
      <p>
        <a href='/database'>← database</a>
      </p>
      <h1>database rows</h1>
      <p>table names and column counts from sqlite.</p>
      <table>
        <thead>
          <tr>
            <th>name</th>
            <th>type</th>
            <th>columns</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.name}>
              <td>{row.name}</td>
              <td>{row.type}</td>
              <td>{row.ncol}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}
