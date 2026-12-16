import createServer from './createServer.jsx'

import handlers from '../routes.jsx'

export default function startServer() {
  const server = createServer({ handlers })

  server.listen(3031, '127.0.0.1', () => {
    process.stdout.write('Node app is listening on 127.0.0.1:3031\n')
  })
}
