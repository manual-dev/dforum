import assert from 'node:assert/strict'
import { test } from 'node:test'

import appRoutes from '../app/routes.ts'
import NotFound from '../app/views/NotFound/index.tsx'
import { buildActiveRoutes, getRoute, setRoutes } from './http.ts'

setRoutes(buildActiveRoutes({ appRoutes, NotFound }))

test('returns the home view route', () => {
  const route = getRoute('/')

  assert.equal(route?.handler.name, 'viewHandler')
  assert.equal(typeof route?.View, 'function')
  assert.ok(route?.manifest)
})

test('uses the not found view for an unmatched path', () => {
  const route = getRoute('/missing')

  assert.equal(route?.handler.name, 'viewHandler')
  assert.equal(typeof route?.View, 'function')
  assert.notEqual(route?.View, getRoute('/')?.View)
})
