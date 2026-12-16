import loadJsxView from './loadJsxView.js'

import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const fixturePath = fileURLToPath(
  new URL('./loadJsxView.fixture.jsx', import.meta.url)
)

test('compiles a JSX view and renders its elements', async () => {
  assert.equal(
    await loadJsxView(fixturePath),
    '<h1 class="title">one &lt; two</h1><strong>friend &amp; neighbor</strong>'
  )
})
