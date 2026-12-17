import getFormFields from './getFormFields.js'
import readForm from './readForm.js'
import { getAction } from './registry.js'

import {
  getContext,
  HTTP_HEADER,
  HTTP_METHOD,
  HTTP_STATUS
} from '../http/index.jsx'

export default async function submitForm() {
  const { params, request, response } = getContext()

  if (!params.fn) {
    request.resume()
    response.writeHead(HTTP_STATUS.NOT_FOUND).end('Method not found')

    return
  }

  const action = await getAction(params.fn)

  if (!action) {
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

  await action.action({ data: getFormFields(form) })
}
