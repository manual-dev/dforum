import createServer from './http/createServer.jsx'
import createRouter from './routing/createRouter.jsx'
import createViewHandler from './view/createViewHandler.jsx'

import Document from '../app/Document/index.jsx'
import NotFound from '../app/Document/NotFound/index.jsx'
import routes from '../app/router.jsx'

const router = createRouter(routes)
const viewHandler = createViewHandler({ router, Document, NotFound })
const server = createServer({ handlers: [viewHandler] })

server.listen(3031, '127.0.0.1', () => {
  process.stdout.write('Node app is listening on 127.0.0.1:3031\n')
})
