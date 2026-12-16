import createRouter from './createRouter.jsx'

import assert from 'node:assert/strict'
import { test } from 'node:test'

function noteHandler() {}

function composeHandler() {}

const router = createRouter({
  '/notes/new': composeHandler,
  '/notes/:id': noteHandler
})

test('returns the handler matching a URL pathname', () => {
  assert.equal(
    router(new URL('http://localhost/notes/42?tab=edit')),
    noteHandler
  )
})

test('checks routes in declaration order', () => {
  assert.equal(
    router(new URL('http://localhost/notes/new')),
    composeHandler
  )
})

test('normalizes a request path trailing slash', () => {
  assert.equal(router('/notes/42/'), noteHandler)
})

test('returns no handler for an unknown path', () => {
  assert.equal(router(new URL('http://localhost/about')), undefined)
})
