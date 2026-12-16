import { getRoute } from './getRoute.jsx'

import assert from 'node:assert/strict'
import { test } from 'node:test'

test('returns the home view route', () => {
  const route = getRoute('/')

  assert.equal(route.handler.name, 'viewHandler')
  assert.equal(route.View.name, 'Home')
})

test('normalizes a trailing slash before matching a path and query', () => {
  const route = getRoute('/public/script/?id=abc123')

  assert.equal(route.handler.name, 'browserScriptHandler')
  assert.deepEqual(route.params, { id: 'abc123' })
})

test('returns URLPattern search parameters', () => {
  const route = getRoute('/public/stylesheet?id=abc123')

  assert.equal(route.handler.name, 'stylesheetHandler')
  assert.deepEqual(route.params, { id: 'abc123' })
})

test('uses the not found view for an unmatched path', () => {
  const route = getRoute('/missing')

  assert.equal(route.handler.name, 'viewHandler')
  assert.equal(route.View.name, 'NotFound')
})
