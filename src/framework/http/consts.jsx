export const HTTP_STATUS = {
  OK: 200,
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  NOT_FOUND: 404,
  METHOD_NOT_ALLOWED: 405,
  SEE_OTHER: 303,
  PAYLOAD_TOO_LARGE: 413,
  UNSUPPORTED_MEDIA_TYPE: 415,
  INTERNAL_SERVER_ERROR: 500
}

export const HTTP_METHOD = {
  GET: 'GET',
  POST: 'POST'
}

export const HTTP_HEADER = {
  ALLOW: 'Allow',
  APP_NAVIGATION: 'App-Navigation',
  CACHE_CONTROL: 'Cache-Control',
  CONTENT_TYPE: 'Content-Type',
  CONTENT_LANGUAGE: 'Content-Language',
  COOKIE: 'Cookie',
  LINK: 'Link',
  LOCATION: 'Location',
  SET_COOKIE: 'Set-Cookie',
  VARY: 'Vary'
}

export const MIME_TYPE = {
  HTML: 'text/html; charset=utf-8',
  CSS: 'text/css; charset=utf-8',
  JAVASCRIPT: 'text/javascript; charset=utf-8',
  PLAIN_TEXT: 'text/plain; charset=utf-8'
}

export const CACHE_CONTROL = {
  PUBLIC_IMMUTABLE: 'public, max-age=31536000, immutable',
  NO_STORE: 'no-store'
}
