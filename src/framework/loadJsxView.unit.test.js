import { renderToString } from './jsx.js'

import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const fixturePath = fileURLToPath(
  new URL('./loadJsxView.fixture.jsx', import.meta.url)
)

test('imports and renders a JSX view', async () => {
  assert.equal(
    renderToString((await import(fixturePath)).default()),
    '<h1 class="title">one &lt; two</h1><strong>friend &amp; neighbor</strong>'
  )
})
