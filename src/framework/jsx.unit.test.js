import { Fragment, jsx, renderToString } from './jsx.js'

import assert from 'node:assert/strict'
import { test } from 'node:test'

test('renders elements and escapes text and attributes', () => {
  const page = jsx(
    'p',
    { title: '<hello>', className: 'message' },
    'a & b'
  )

  assert.equal(
    renderToString(page),
    '<p title="&lt;hello&gt;" class="message">a &amp; b</p>'
  )
})

test('renders fragments, nested elements, and boolean attributes', () => {
  const page = jsx(
    Fragment,
    null,
    jsx('input', { disabled: true }),
    jsx('strong', null, 'hello')
  )

  assert.equal(
    renderToString(page),
    '<input disabled><strong>hello</strong>'
  )
})
