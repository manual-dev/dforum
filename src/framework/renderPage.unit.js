import renderPage from './renderPage.js'

import assert from 'node:assert/strict'
import test from 'node:test'

const documentTemplate = '<main><!-- view --></main>'
const routes = { '/sample': 'Sample' }
const views = {
  Sample: '<h1>Sample page</h1>',
  NotFound: '<h1>Missing page</h1>'
}

test('renders the selected view inside the document', () => {
  const page = renderPage({
    pathname: '/sample',
    routes,
    documentTemplate,
    views
  })

  assert.equal(page.status, 200)
  assert.equal(page.html, '<main><h1>Sample page</h1></main>')
})

test('renders the not found view for an unknown route', () => {
  const page = renderPage({
    pathname: '/missing',
    routes,
    documentTemplate,
    views
  })

  assert.equal(page.status, 404)
  assert.equal(page.html, '<main><h1>Missing page</h1></main>')
})
