import { renderToString } from './render.jsx'

import assert from 'node:assert/strict'
import { test } from 'node:test'

const missingHandlerMessage =
  /requires a handler exported by the view's browser module/u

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

test('renders browser handlers as event references', () => {
  const page = <button onclick={{ id: 'handler-1' }}>click</button>

  assert.equal(
    renderToString(page),
    '<button data-on="click:handler-1">click</button>'
  )
})

test('requires browser handler references for event attributes', () => {
  assert.throws(
    () => <button onclick={() => {}}>click</button>,
    missingHandlerMessage
  )
})
