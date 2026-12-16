import { requests } from './requestContext.jsx'

import handlers from '../routes.jsx'
import createRouter from '../routing/createRouter.jsx'

const router = createRouter(handlers)

export default async function handleRequest(request, response) {
  try {
    const route = router(request.url ?? '/')

    if (!route) {
      throw new Error(`No request handler for ${request.url}`)
    }

    await requests.run({ request, response, ...route }, () =>
      route.handler()
    )
  } catch {
    response.writeHead(500, {
      'Content-Type': 'text/plain; charset=utf-8'
    })

    response.end('Internal server error')
  }
}
