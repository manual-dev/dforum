import { buildClient, watchServerEntry } from './build.js'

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

const outFile = path.join(cacheDirectory, 'http.mjs')
const outFileUrl = pathToFileURL(outFile).href
const client = buildClient()

let httpModule

async function onRebuild({ clientScript }) {
  if (!httpModule) {
    return
  }

  httpModule.clearStaticCache()

  const updated = await import(`${outFileUrl}?v=${Date.now()}`)

  httpModule.setRoutes(updated.buildActiveRoutes(clientScript))
  httpModule.publish('__dev')
}

const { staticDir, clientScript, ctx } = await watchServerEntry(
  path.resolve(frameworkDirectory, 'http.js'),
  outFile,
  onRebuild,
  client
)

httpModule = await import(outFileUrl)
httpModule.openDatabase()

const server = httpModule.startHttpServer({ staticDir, clientScript })

server.once('close', () => {
  void ctx.dispose()
  httpModule.closeDatabase()
})
