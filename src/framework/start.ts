import { buildBrowserAssets } from './build.ts'
import { closeDatabase, openDatabase } from './database.ts'
import { startHttpServer } from './http.ts'

import appRoutes from '../app/routes.ts'
import Document from '../app/views/@Root/index.tsx'
import NotFound from '../app/views/NotFound/index.tsx'

const { staticDir, clientScript } = await buildBrowserAssets()

openDatabase()

const server = startHttpServer({
  staticDir,
  clientScript,
  appRoutes,
  Document,
  NotFound
})

function shutdown(): void {
  void server.stop(true)
  closeDatabase()
}

process.once('SIGINT', shutdown)
process.once('SIGTERM', shutdown)
