import { buildClient, buildServerEntry } from './build.js'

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
const { staticDir, clientScript } = await buildServerEntry(
  path.resolve(frameworkDirectory, 'http.js'),
  outFile,
  buildClient()
)

const { closeDatabase, openDatabase, startHttpServer } = await import(
  pathToFileURL(outFile).href
)

openDatabase()

const server = startHttpServer({ staticDir, clientScript })

server.once('close', closeDatabase)
