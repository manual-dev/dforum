import { t } from '#i18n'
import copy from './copy.js'

import Emitter from './Emitter.jsx'
import Listener from './Listener.jsx'

export default () => (
  <>
    <h1>{t(copy.title)}</h1>
    <p>
      {t(copy.description, {
        on: t(copy.on),
        off: t(copy.off)
      })}
    </p>
    <Emitter />
    <Listener />
  </>
)
