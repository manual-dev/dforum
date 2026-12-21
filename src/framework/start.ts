import { buildBrowserAssets } from './build.ts'
import { closeDatabase, openDatabase } from './database.ts'
import { startHttpServer } from './http.ts'

const staticDir = await buildBrowserAssets()

openDatabase()

const server = startHttpServer({ staticDir })

function shutdown(): void {
  void server.stop(true)
  closeDatabase()
}

process.once('SIGINT', shutdown)
process.once('SIGTERM', shutdown)
