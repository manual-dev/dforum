import renderPage from './renderPage.js'

import { jsx } from '../jsx/render.js'
import createRouter from '../routing/createRouter.js'
import assert from 'node:assert/strict'
import { test } from 'node:test'

function Document({ children }) {
  return jsx('main', { children })
}

const router = createRouter({ '/sample': 'Sample' })
const views = {
  Sample: () => jsx('h1', { children: 'Sample page' }),
  NotFound: () => jsx('h1', { children: 'Missing page' })
}

test('renders the selected view inside the document', () => {
  const page = renderPage({
    url: new URL('http://localhost/sample'),
    router,
    Document,
    views
  })

  assert.equal(page.status, 200)
  assert.equal(page.html, '<main><h1>Sample page</h1></main>')
})

test('renders the not found view for an unknown route', () => {
  const page = renderPage({
    url: new URL('http://localhost/missing'),
    router,
    Document,
    views
  })

  assert.equal(page.status, 404)
  assert.equal(page.html, '<main><h1>Missing page</h1></main>')
})
