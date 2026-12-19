import { buildClient, watchAppBundle } from './build.js'
import { closeDatabase, openDatabase } from './database.js'
import {
  buildActiveRoutes,
  clearStaticCache,
  setRoutes,
  startHttpServer
} from './http.js'
import { publish } from './live.js'

import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const frameworkDirectory = path.dirname(
  fileURLToPath(import.meta.url)
)
const rootDirectory = path.resolve(frameworkDirectory, '../..')
const cacheDirectory = path.join(
  rootDirectory,
  'node_modules/.cache/dforum'
)

mkdirSync(cacheDirectory, { recursive: true })

const appOutFile = path.join(cacheDirectory, 'app.mjs')
const appOutFileUrl = pathToFileURL(appOutFile).href
const client = buildClient()

async function onRebuild({ clientScript }) {
  clearStaticCache()

  const updated = await import(`${appOutFileUrl}?v=${Date.now()}`)

  setRoutes(
    buildActiveRoutes({
      appRoutes: updated.appRoutes,
      Document: updated.Document,
      NotFound: updated.NotFound,
      clientScript
    })
  )
  publish('__dev')
}

const { staticDir, clientScript, ctx } = await watchAppBundle(
  appOutFile,
  onRebuild,
  client
)
const initialApp = await import(appOutFileUrl)

openDatabase()

const server = startHttpServer({
  staticDir,
  clientScript,
  appRoutes: initialApp.appRoutes,
  Document: initialApp.Document,
  NotFound: initialApp.NotFound
})

server.once('close', () => {
  void ctx.dispose()
  closeDatabase()
})
