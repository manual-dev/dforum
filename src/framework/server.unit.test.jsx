import { buildActiveRoutes, getRoute, setRoutes } from './http.js'

import appRoutes from '../app/routes.jsx'
import NotFound from '../app/views/NotFound/index.jsx'
import assert from 'node:assert/strict'
import { test } from 'node:test'

setRoutes(buildActiveRoutes({ appRoutes, NotFound }))

test('returns the home view route', () => {
  const route = getRoute('/')

  assert.equal(route.handler.name, 'viewHandler')
  assert.equal(typeof route.View, 'function')
  assert.equal(route.View.apiScope, 'Home')
})

test('uses the not found view for an unmatched path', () => {
  const route = getRoute('/missing')

  assert.equal(route.handler.name, 'viewHandler')
  assert.equal(typeof route.View, 'function')
  assert.notEqual(route.View, getRoute('/').View)
})
