import createRouter from './createRouter.jsx'

import assert from 'node:assert/strict'
import { test } from 'node:test'

test('matches URL patterns and returns named parameters', () => {
  const router = createRouter({ '/notes/:id': 'Note' })
  const url = new URL('http://localhost/notes/42?tab=edit')

  assert.deepEqual(router(url), {
    url,
    page: 'Note',
    route: '/notes/:id',
    params: { id: '42' }
  })
})

test('checks routes in declaration order', () => {
  const router = createRouter({
    '/notes/new': 'Compose',
    '/notes/:id': 'Note'
  })

  assert.equal(
    router(new URL('http://localhost/notes/new'))?.page,
    'Compose'
  )
})

test('matches paths with or without a trailing slash', () => {
  const router = createRouter({ '/notes/:id': 'Note' })

  assert.equal(
    router(new URL('http://localhost/notes/42/'))?.params.id,
    '42'
  )
})

test('returns no match for an unknown path', () => {
  const router = createRouter({ '/notes/:id': 'Note' })

  assert.equal(router(new URL('http://localhost/about')), undefined)
})
