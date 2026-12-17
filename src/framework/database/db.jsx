import { DatabaseSync } from 'node:sqlite'

export let db

export function connectDatabase(file) {
  if (db?.isOpen) {
    db.close()
  }

  db = new DatabaseSync(file)

  return db
}

export function closeDatabase() {
  if (db?.isOpen) {
    db.close()
  }
}
