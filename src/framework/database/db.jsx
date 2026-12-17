import { DatabaseSync } from 'node:sqlite'

export let db
export let sql

export function connectDatabase(file) {
  if (db?.isOpen) {
    db.close()
  }

  db = new DatabaseSync(file)
  sql = db.createTagStore()

  return db
}

export function closeDatabase() {
  if (db?.isOpen) {
    db.close()
  }
}
