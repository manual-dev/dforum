import handleRequest from './handleRequest.jsx'

import { closeDatabase, openDatabase } from '../database/index.jsx'
import { serveLive } from '../live/index.jsx'
import { createServer } from 'node:http'

export default function startServer() {
  openDatabase()

  const server = createServer(handleRequest)

  serveLive(server)
  server.once('close', closeDatabase)

  server.listen(3031, '127.0.0.1', () => {
    process.stdout.write('Node app is listening on 127.0.0.1:3031\n')
  })
}
