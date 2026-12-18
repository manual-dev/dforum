import { getRoute } from './getRoute.jsx'

import assert from 'node:assert/strict'
import { test } from 'node:test'

test('returns the home view route', () => {
  const route = getRoute('/')

  assert.equal(route.handler.name, 'viewHandler')
  assert.equal(typeof route.View, 'function')
  assert.equal(route.View.apiScope, 'Home')
})

test('matches a browser script route and exposes its id', () => {
  const route = getRoute('/public/script/abc123.js')

  assert.equal(route.handler.name, 'browserScriptHandler')
  assert.equal(route.params.id, 'abc123')
})

test('returns URLPattern search parameters', () => {
  const route = getRoute('/public/stylesheet?id=abc123')

  assert.equal(route.handler.name, 'stylesheetHandler')
  assert.deepEqual(route.params, { id: 'abc123' })
})

test('uses the not found view for an unmatched path', () => {
  const route = getRoute('/missing')

  assert.equal(route.handler.name, 'viewHandler')
  assert.equal(typeof route.View, 'function')
  assert.notEqual(route.View, getRoute('/').View)
})
