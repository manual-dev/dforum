import { renderToString } from './render.jsx'

import assert from 'node:assert/strict'
import { test } from 'node:test'

test('renders elements and escapes text and attributes', () => {
  const page = (
    <p
      title='<hello>'
      className='message'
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
      <input disabled />
      <strong>hello</strong>
    </>
  )

  assert.equal(
    renderToString(page),
    '<input disabled><strong>hello</strong>'
  )
})
