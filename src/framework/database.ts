import { Database } from 'bun:sqlite'
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync
} from 'node:fs'
import path from 'node:path'

import type { OpenDatabaseOptions } from './types.ts'

export let db: Database | undefined

function migrationFiles(directory: string): string[] {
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

function initializeDatabase(database: Database, app: string): void {
  const directory = path.join(app, 'migrations')
  const files = migrationFiles(directory)

  database.run('BEGIN IMMEDIATE')

  try {
    const row = database.query('PRAGMA user_version').get() as {
      user_version: number
    }
    const version = Number(row.user_version)

    if (version > files.length) {
      throw new Error(
        `Database version ${version} is ahead of the available migrations.`
      )
    }

    for (const file of files.slice(version)) {
      try {
        database.run(readFileSync(path.join(directory, file), 'utf8'))
      } catch (cause) {
        throw new Error(`Migration ${file} failed`, { cause })
      }
    }

    if (version < files.length) {
      database.run(`PRAGMA user_version = ${files.length}`)
    }

    database.run('COMMIT')
  } catch (error) {
    if (database.inTransaction) {
      database.run('ROLLBACK')
    }

    throw error
  }
}

export function openDatabase({
  app = path.resolve('src/app'),
  file = path.resolve('data/app.sqlite')
}: OpenDatabaseOptions = {}): Database {
  if (file !== ':memory:') {
    mkdirSync(path.dirname(file), { recursive: true })
  }

  db?.close()
  db = new Database(file, { create: true })

  try {
    db.run('PRAGMA journal_mode = WAL')
    db.run('PRAGMA foreign_keys = ON')
    initializeDatabase(db, app)
  } catch (error) {
    db.close()
    throw error
  }

  return db
}

export function closeDatabase(): void {
  db?.close()
}
