import { getContext } from './context.ts'

import { createIntl } from '@formatjs/intl'
import { globSync, readFileSync } from 'node:fs'
import path from 'node:path'

import type { LanguageContext } from './types.ts'
import type { IntlShape } from '@formatjs/intl'

const localeDirectory = path.resolve('src/app/locales')
const catalogs = new Map<string, IntlShape>([
  [
    'en',
    createIntl({ locale: 'en', defaultLocale: 'en', messages: {} })
  ]
])

for (const file of globSync('*.json', { cwd: localeDirectory })) {
  const locale = new Intl.Locale(
    path.basename(file, '.json')
  ).toString()

  catalogs.set(
    locale,
    createIntl({
      locale,
      defaultLocale: 'en',
      messages: JSON.parse(
        readFileSync(path.join(localeDirectory, file), 'utf8')
      ) as Record<string, string>
    })
  )
}

export const locales = [...catalogs.keys()]

export function isLocale(locale: unknown): locale is string {
  return typeof locale === 'string' && catalogs.has(locale)
}

export function getLanguage(cookie = ''): LanguageContext {
  const selected = cookie
    .split(';')
    .map((value) => value.trim())
    .find((value) => value.startsWith('dforum-locale='))
    ?.slice('dforum-locale='.length)
  const locale = isLocale(selected) ? selected : 'en'

  return { locale, intl: catalogs.get(locale)! }
}

type Translate = IntlShape['formatMessage']

export const t = ((...args: Parameters<Translate>) =>
  getContext().intl.formatMessage(...args)) as Translate
