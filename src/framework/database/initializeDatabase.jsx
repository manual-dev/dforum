import { existsSync, readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'

function migrationFiles(directory) {
  if (!existsSync(directory)) {
    return []
  }

  const files = readdirSync(directory)
    .filter((file) => file.endsWith('.sql'))
    .sort()

  for (const [index, file] of files.entries()) {
    const prefix = String(index + 1).padStart(3, '0')

    if (!file.startsWith(`${prefix}-`)) {
      throw new Error(
        `Expected migration ${prefix}-*.sql, found ${file}.`
      )
    }
  }

  return files
}

export default function initializeDatabase(db, app) {
  const directory = path.join(app, 'migrations')
  const files = migrationFiles(directory)

  db.exec('BEGIN IMMEDIATE')

  try {
    const version = Number(
      db.prepare('PRAGMA user_version').get().user_version
    )

    if (version > files.length) {
      throw new Error(
        `Database version ${version} is ahead of the available migrations.`
      )
    }

    for (const file of files.slice(version)) {
      try {
        db.exec(readFileSync(path.join(directory, file), 'utf8'))
      } catch (cause) {
        throw new Error(`Migration ${file} failed`, { cause })
      }
    }

    if (version < files.length) {
      db.exec(`PRAGMA user_version = ${files.length}`)
    }

    db.exec('COMMIT')
  } catch (error) {
    if (db.isTransaction) {
      db.exec('ROLLBACK')
    }

    throw error
  }
}
