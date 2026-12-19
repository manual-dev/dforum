import { getRoute } from './getRoute.jsx'

import assert from 'node:assert/strict'
import { test } from 'node:test'

test('returns the home view route', () => {
  const route = getRoute('/')

  assert.equal(route.handler.name, 'viewHandler')
  assert.equal(typeof route.View, 'function')
  assert.equal(route.View.apiScope, 'Home')
})

test('matches a public file route and exposes its id', () => {
  const route = getRoute('/public/file/abc123.js')

  assert.equal(route.handler.name, 'fileHandler')
  assert.equal(route.params.id, 'abc123.js')
})

test('matches a public stylesheet file', () => {
  const route = getRoute('/public/file/abc123.css')

  assert.equal(route.handler.name, 'fileHandler')
  assert.equal(route.params.id, 'abc123.css')
})

test('uses the not found view for an unmatched path', () => {
  const route = getRoute('/missing')

  assert.equal(route.handler.name, 'viewHandler')
  assert.equal(typeof route.View, 'function')
  assert.notEqual(route.View, getRoute('/').View)
})
