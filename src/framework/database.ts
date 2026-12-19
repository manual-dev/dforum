import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync
} from 'node:fs'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'

import type { OpenDatabaseOptions } from './types.ts'

export let db: DatabaseSync | undefined
export let sql: ReturnType<DatabaseSync['createTagStore']> | undefined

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

function initializeDatabase(
  database: DatabaseSync,
  app: string
): void {
  const directory = path.join(app, 'migrations')
  const files = migrationFiles(directory)

  database.exec('BEGIN IMMEDIATE')

  try {
    const row = database.prepare('PRAGMA user_version').get() as {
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
        database.exec(
          readFileSync(path.join(directory, file), 'utf8')
        )
      } catch (cause) {
        throw new Error(`Migration ${file} failed`, { cause })
      }
    }

    if (version < files.length) {
      database.exec(`PRAGMA user_version = ${files.length}`)
    }

    database.exec('COMMIT')
  } catch (error) {
    if (database.isTransaction) {
      database.exec('ROLLBACK')
    }

    throw error
  }
}

export function openDatabase({
  app = path.resolve('src/app'),
  file = path.resolve('data/app.sqlite')
}: OpenDatabaseOptions = {}): DatabaseSync {
  if (file !== ':memory:') {
    mkdirSync(path.dirname(file), { recursive: true })
  }

  if (db?.isOpen) {
    db.close()
  }

  db = new DatabaseSync(file)
  sql = db.createTagStore()

  try {
    db.exec('PRAGMA journal_mode = WAL')
    initializeDatabase(db, app)
  } catch (error) {
    db.close()
    throw error
  }

  return db
}

export function closeDatabase(): void {
  if (db?.isOpen) {
    db.close()
  }
}
