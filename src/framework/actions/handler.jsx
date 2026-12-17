import submitForm from './submitForm.js'

import {
  CACHE_CONTROL,
  getContext,
  HTTP_HEADER
} from '../http/index.jsx'

export default async function actionsHandler() {
  const { response } = getContext()

  response.setHeader(
    HTTP_HEADER.CACHE_CONTROL,
    CACHE_CONTROL.NO_STORE
  )

  await submitForm()
}
