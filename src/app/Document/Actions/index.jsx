import { echo } from './actions'
import css from './style'

export default function Actions() {
  return (
    <>
      <h1>try an action</h1>
      <p>submit this form to see the action response</p>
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
