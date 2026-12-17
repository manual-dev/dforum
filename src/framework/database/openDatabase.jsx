import { closeDatabase, connectDatabase, db, sql } from './db.jsx'
import initializeDatabase from './initializeDatabase.jsx'

import { mkdirSync } from 'node:fs'
import path from 'node:path'

export { closeDatabase, db, sql }

export function openDatabase({
  app = path.resolve('src/app'),
  file = path.resolve('data/app.sqlite')
} = {}) {
  if (file !== ':memory:') {
    mkdirSync(path.dirname(file), { recursive: true })
  }

  const database = connectDatabase(file)

  try {
    database.exec('PRAGMA journal_mode = WAL')
    initializeDatabase(database, app)
  } catch (error) {
    database.close()
    throw error
  }

  return database
}
