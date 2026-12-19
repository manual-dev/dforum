import { bus } from '#bus'
import { t } from '#i18n'
import { publish, subscribe } from '#live'
import copy from './copy.js'

const topic = 'bus-demo.message'

let message
let received = 0
let listening = true

function rememberMessage(value) {
  message = value
  received += 1

  publish('bus')
}

bus.on(topic, rememberMessage)

function toggleListener() {
  if (listening) {
    bus.off(topic, rememberMessage)
  } else {
    bus.on(topic, rememberMessage)
  }

  listening = !listening
}

export default () => {
  subscribe('bus')

  return (
    <section>
      <h2>{t(copy.eventListener)}</h2>
      <p>
        {t(copy.lastMessage, {
          message: message ?? t(copy.noMessages)
        })}
      </p>
      <p>{t(copy.messagesReceived, { count: received })}</p>
      <form action={toggleListener}>
        <button>
          {t(listening ? copy.stopListening : copy.startListening)}
        </button>
      </form>
    </section>
  )
}
