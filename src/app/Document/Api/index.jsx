import { echo } from './api'
import css from './style'

export default function Api() {
  return (
    <>
      <h1>try an api function</h1>
      <p>submit this form to see the api response</p>
      <form
        action={echo}
        method='post'
        class={css.form}
      >
        <label>
          message
          <input
            name='message'
            required
          />
        </label>
        <button>send</button>
      </form>
    </>
  )
}
