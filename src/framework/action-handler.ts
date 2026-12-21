import { StatusCodes } from 'http-status-codes'

import { getContext } from './http.ts'
import { getApiFunction } from './jsx.ts'

export const MAX_FORM_BODY_SIZE = 10 * 1024 * 1024 + 65_536

function textResponse(
  message: string,
  status: number,
  baseHeaders: Headers,
  extra?: Record<string, string>
): Response {
  const headers = new Headers(baseHeaders)

  headers.set('Content-Type', 'text/plain; charset=utf-8')

  if (extra) {
    for (const [key, value] of Object.entries(extra)) {
      headers.set(key, value)
    }
  }

  return new Response(message, { status, headers })
}

function firstHeaderValue(value: string | null): string | undefined {
  const first = value?.split(',')[0]?.trim()

  return first || undefined
}

function getRequestOrigin(request: Request): string | undefined {
  const protocol = firstHeaderValue(
    request.headers.get('x-forwarded-proto')
  )
  const host =
    firstHeaderValue(request.headers.get('x-forwarded-host')) ??
    firstHeaderValue(request.headers.get('host'))

  if (host) {
    return URL.parse(`${protocol ?? 'http'}://${host}`)?.origin
  }

  return URL.parse(request.url)?.origin
}

function isSameOriginPost(request: Request): boolean {
  const expectedOrigin = getRequestOrigin(request)
  const origin = request.headers.get('origin')

  if (origin) {
    return Boolean(expectedOrigin) && origin === expectedOrigin
  }

  const fetchSite = request.headers.get('sec-fetch-site')

  if (fetchSite) {
    return fetchSite === 'same-origin' || fetchSite === 'none'
  }

  return true
}

function getSafeRedirectLocation(request: Request): string {
  const referer = request.headers.get('referer')
  const url = referer ? URL.parse(referer) : undefined
  const expectedOrigin = getRequestOrigin(request)

  if (!url || !expectedOrigin || url.origin !== expectedOrigin) {
    return '/'
  }

  const location = `${url.pathname}${url.search}`

  return location.startsWith('//') ? '/' : location
}

function getFormFields(
  form: FormData
): Record<string, FormDataEntryValue | FormDataEntryValue[]> {
  const fields = new Map<
    string,
    FormDataEntryValue | FormDataEntryValue[]
  >()

  for (const [name, value] of form) {
    const previous = fields.get(name)

    if (previous === undefined) {
      fields.set(name, value)
    } else if (Array.isArray(previous)) {
      previous.push(value)
    } else {
      fields.set(name, [previous, value])
    }
  }

  return Object.fromEntries(fields)
}

export async function actionHandler(): Promise<Response> {
  const { params, request, headers } = getContext()

  headers.set('Cache-Control', 'no-store')

  if (request.method !== 'POST') {
    return textResponse(
      'Method not allowed',
      StatusCodes.METHOD_NOT_ALLOWED,
      headers,
      { Allow: 'POST' }
    )
  }

  const apiFunction = params.fn
    ? getApiFunction(params.fn)
    : undefined

  if (!apiFunction) {
    return textResponse(
      'Method not found',
      StatusCodes.NOT_FOUND,
      headers
    )
  }

  if (!isSameOriginPost(request)) {
    return textResponse(
      'Cross-site POST rejected.',
      StatusCodes.FORBIDDEN,
      headers
    )
  }

  let form: FormData

  try {
    form = await request.formData()
  } catch (error) {
    if (error instanceof TypeError && !request.signal.aborted) {
      return textResponse(
        'Invalid form data.',
        StatusCodes.BAD_REQUEST,
        headers
      )
    }

    throw error
  }

  const hasClientScript = form.has('_dforum_client')

  form.delete('_dforum_client')

  const result = await apiFunction({ data: getFormFields(form) })

  if (result instanceof Response) {
    return result
  }

  if (result === undefined) {
    if (hasClientScript) {
      return new Response(null, {
        status: StatusCodes.NO_CONTENT,
        headers
      })
    }

    headers.set('Location', getSafeRedirectLocation(request))

    return new Response(null, {
      status: StatusCodes.SEE_OTHER,
      headers
    })
  }

  return Response.json(result, {
    status: StatusCodes.OK,
    headers
  })
}
