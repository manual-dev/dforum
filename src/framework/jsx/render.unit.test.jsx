import { renderToString } from './render.jsx'

import assert from 'node:assert/strict'
import { test } from 'node:test'

test('renders elements and escapes text and attributes', () => {
  const page = (
    <p
      title='<hello>'
      class='message'
    >
      a & b
    </p>
  )

  assert.equal(
    renderToString(page),
    '<p title="&lt;hello&gt;" class="message">a &amp; b</p>'
  )
})

test('renders fragments, nested elements, and boolean attributes', () => {
  const page = (
    <>
      <label for='name'>name</label>
      <input disabled />
      <strong>hello</strong>
    </>
  )

  assert.equal(
    renderToString(page),
    '<label for="name">name</label><input disabled><strong>hello</strong>'
  )
})
