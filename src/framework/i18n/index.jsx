import { getContext } from '#http'

import { createIntl } from '@formatjs/intl'
import { globSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const directory = path.dirname(fileURLToPath(import.meta.url))
const localeDirectory = path.resolve(directory, '../../app/locales')
const internationalizations = new Map([
  [
    'en',
    createIntl({ locale: 'en', defaultLocale: 'en', messages: {} })
  ]
])

for (const file of globSync('*.json', { cwd: localeDirectory })) {
  const locale = new Intl.Locale(
    path.basename(file, '.json')
  ).toString()

  internationalizations.set(
    locale,
    createIntl({
      locale,
      defaultLocale: 'en',
      messages: JSON.parse(
        readFileSync(path.join(localeDirectory, file), 'utf8')
      )
    })
  )
}

export const locales = [...internationalizations.keys()]

export function isLocale(locale) {
  return internationalizations.has(locale)
}

export function getLanguage(cookie = '') {
  const selected = cookie
    .split(';')
    .map((value) => value.trim())
    .find((value) => value.startsWith('dforum-locale='))
    ?.slice('dforum-locale='.length)
  const locale = isLocale(selected) ? selected : 'en'

  return { locale, intl: internationalizations.get(locale) }
}

export function t(...args) {
  return getContext().intl.formatMessage(...args)
}
