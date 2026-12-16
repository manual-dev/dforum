import createRouter from './createRouter.jsx'

import assert from 'node:assert/strict'
import { test } from 'node:test'

function noteHandler() {}

function composeHandler() {}
function stylesheetHandler() {}

const router = createRouter({
  '/notes/new': { handler: composeHandler },
  '/notes/:id': { handler: noteHandler },
  '/public/stylesheet?id=:id': { handler: stylesheetHandler }
})

test('returns the handler matching a URL pathname', () => {
  assert.equal(
    router(new URL('http://localhost/notes/42?tab=edit')).handler,
    noteHandler
  )
})

test('checks routes in declaration order', () => {
  assert.equal(
    router(new URL('http://localhost/notes/new')).handler,
    composeHandler
  )
})

test('normalizes a request path trailing slash', () => {
  assert.equal(router('/notes/42/').handler, noteHandler)
})

test('returns URLPattern parameters for the matched route', () => {
  const route = router('/public/stylesheet?id=abc123')

  assert.equal(route.handler, stylesheetHandler)
  assert.deepEqual(route.params, { id: 'abc123' })
})

test('returns no handler for an unknown path', () => {
  assert.equal(router(new URL('http://localhost/about')), undefined)
})
