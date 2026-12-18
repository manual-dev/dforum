import { getContext } from '#http'
import { isLocale, t } from '#i18n'
import copy from './copy.js'

import {
  HTTP_HEADER,
  HTTP_STATUS
} from '../../../framework/http/index.jsx'

function setLanguage({ data }) {
  const { request, response } = getContext()

  if (!isLocale(data.locale)) {
    response.writeHead(HTTP_STATUS.BAD_REQUEST).end()

    return
  }

  const referer = request.headers.referer
  const url = referer ? URL.parse(referer) : undefined

  response
    .writeHead(HTTP_STATUS.SEE_OTHER, {
      [HTTP_HEADER.LOCATION]: url
        ? `${url.pathname}${url.search}`
        : '/',
      [HTTP_HEADER.SET_COOKIE]: `dforum-locale=${data.locale}; Path=/; Max-Age=31536000; SameSite=Lax; HttpOnly`
    })
    .end()
}

export default function languagePicker({ locale, locales }) {
  if (locales.length < 2) {
    return null
  }

  return (
    <form action={setLanguage}>
      <label>
        {t(copy.language)}
        <select name='locale'>
          {locales.map((option) => (
            <option
              value={option}
              selected={option === locale}
            >
              {option}
            </option>
          ))}
        </select>
      </label>
      <button type='submit'>{t(copy.use)}</button>
    </form>
  )
}
