import createRequestHandler from './createRequestHandler.jsx'

import { createServer as createHttpServer } from 'node:http'

export default function createServer({ handlers }) {
  const handleRequest = createRequestHandler({ handlers })

  return createHttpServer(handleRequest)
}
