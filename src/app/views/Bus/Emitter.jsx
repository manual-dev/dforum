import { bus } from '#bus'
import { t } from '#i18n'
import copy from './copy.js'

function sendMessage({ data }) {
  bus.emit('bus-demo.message', data.message)
}

export default () => (
  <section>
    <h2>{t(copy.sendEvent)}</h2>
    <form action={sendMessage}>
      <label>
        {t(copy.message)}
        <input
          name='message'
          required
        />
      </label>
      <button>{t(copy.send)}</button>
    </form>
  </section>
)
