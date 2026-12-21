import { getContext } from './http.ts'
import { getApiFunction } from './jsx.ts'

import { StatusCodes } from 'http-status-codes'

function getRequestOrigin(request: Request): string | undefined {
  const protocol = request.headers.get('x-forwarded-proto')
  const host =
    request.headers.get('x-forwarded-host') ??
    request.headers.get('host')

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

  if (!url || (expectedOrigin && url.origin !== expectedOrigin)) {
    return '/'
  }

  return `${url.pathname}${url.search}`
}

function textResponse(
  status: number,
  message: string,
  extraHeaders?: Record<string, string>
): Response {
  return new Response(message, {
    status,
    headers: {
      'Cache-Control': 'no-store',
      'Content-Type': 'text/plain; charset=utf-8',
      ...extraHeaders
    }
  })
}

async function readForm(
  request: Request
): Promise<FormData | Response> {
  try {
    return await request.formData()
  } catch (error) {
    if (error instanceof TypeError) {
      return textResponse(
        StatusCodes.BAD_REQUEST,
        'Invalid form data.'
      )
    }

    throw error
  }
}

export async function actionHandler(): Promise<Response> {
  const { params, request, headers } = getContext()

  headers.set('Cache-Control', 'no-store')

  const apiFunction = params.fn && getApiFunction(params.fn)

  if (!apiFunction) {
    return textResponse(StatusCodes.NOT_FOUND, 'Method not found')
  }

  if (request.method !== 'POST') {
    return textResponse(
      StatusCodes.METHOD_NOT_ALLOWED,
      'Method not allowed',
      { Allow: 'POST' }
    )
  }

  if (!isSameOriginPost(request)) {
    return textResponse(
      StatusCodes.FORBIDDEN,
      'Cross-site POST rejected.'
    )
  }

  const form = await readForm(request)

  if (form instanceof Response) {
    return form
  }

  const hasClientScript = form.has('_dforum_client')

  form.delete('_dforum_client')

  const result = await apiFunction({ data: form.toJSON() })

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
