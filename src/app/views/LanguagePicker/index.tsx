import { getContext } from '#context'
import { isLocale, t } from '#i18n'
import copy from './copy.ts'

import { StatusCodes } from 'http-status-codes'

function setLanguage({ data }) {
  const { request } = getContext()

  if (!isLocale(data.locale)) {
    return new Response(null, { status: StatusCodes.BAD_REQUEST })
  }

  const referer = request.headers.get('referer')
  const url = referer ? URL.parse(referer) : undefined

  return new Response(null, {
    status: StatusCodes.SEE_OTHER,
    headers: {
      'Location': url ? `${url.pathname}${url.search}` : '/',
      'Set-Cookie': `dforum-locale=${data.locale}; Path=/; Max-Age=31536000; SameSite=Lax; HttpOnly`
    }
  })
}

export default ({ locale, locales }) => {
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
