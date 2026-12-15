import renderPage from './renderPage.js'

import assert from 'node:assert/strict'
import test from 'node:test'

test('renders the home view inside the document', async () => {
  const page = await renderPage('/')

  assert.equal(page.status, 200)
  assert.match(page.html, /<title>dforum<\/title>/)
  assert.match(page.html, /<h1>dforum<\/h1>/)
  assert.doesNotMatch(page.html, /<!-- view -->/)
})

test('renders the not found view for an unknown route', async () => {
  const page = await renderPage('/missing')

  assert.equal(page.status, 404)
  assert.match(page.html, /<h1>page not found<\/h1>/)
})
