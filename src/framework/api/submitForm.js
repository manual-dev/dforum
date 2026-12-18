import getFormFields from './getFormFields.js'
import readForm from './readForm.js'
import { getApiFunction } from './registry.js'

import {
  getContext,
  HTTP_HEADER,
  HTTP_METHOD,
  HTTP_STATUS
} from '../http/index.jsx'

function redirectToReferer(request, response) {
  const referer = request.headers.referer
  const url = referer ? URL.parse(referer) : undefined
  const location = url ? `${url.pathname}${url.search}` : '/'

  response
    .writeHead(HTTP_STATUS.SEE_OTHER, {
      [HTTP_HEADER.LOCATION]: location
    })
    .end()
}

export default async function submitForm() {
  const { params, request, response } = getContext()

  if (!params.fn) {
    request.resume()
    response.writeHead(HTTP_STATUS.NOT_FOUND).end('Method not found')

    return
  }

  const apiFunction = getApiFunction(params.fn)

  if (!apiFunction) {
    request.resume()
    response.writeHead(HTTP_STATUS.NOT_FOUND).end('Method not found')

    return
  }

  if (request.method !== HTTP_METHOD.POST) {
    request.resume()
    response
      .writeHead(HTTP_STATUS.METHOD_NOT_ALLOWED, {
        [HTTP_HEADER.ALLOW]: HTTP_METHOD.POST
      })
      .end('Method not allowed')

    return
  }

  const form = await readForm()

  if (!form) {
    return
  }

  const hasClientScript = form.has('_dforum_client')

  form.delete('_dforum_client')

  const result = await apiFunction({ data: getFormFields(form) })

  if (result === undefined && !response.writableEnded) {
    if (hasClientScript) {
      response.writeHead(HTTP_STATUS.NO_CONTENT).end()
    } else {
      redirectToReferer(request, response)
    }
  }
}
