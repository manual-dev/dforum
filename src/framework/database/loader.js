import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const modes = new Set(['all', 'get', 'run'])
const databaseUrl = new URL('./db.jsx', import.meta.url).href

export default function loadSql(url) {
  const sql = readFileSync(fileURLToPath(url), 'utf8').trim()
  const requestedMode = sql.match(
    /^--\s*@mode\s+(all|get|run)\b/iu
  )?.[1]
  const mode = modes.has(requestedMode?.toLowerCase())
    ? requestedMode.toLowerCase()
    : 'all'

  return {
    format: 'module',
    shortCircuit: true,
    source: `
      import { db } from ${JSON.stringify(databaseUrl)};
      let connection;
      let stmt;
      export default function execute(params = {}) {
        if (connection !== db) {
          connection = db;
          stmt = db.prepare(${JSON.stringify(sql)});
        }
        return stmt.${mode}(params);
      }
    `
  }
}
