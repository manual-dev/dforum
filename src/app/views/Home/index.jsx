import { t } from '#i18n'
import copy from './copy.js'

export default () => {
  return (
    <>
      <h1 class='title'>{t(copy.title)}</h1>
      <p>{t(copy.description)}</p>
      <p>
        <a href='/api-demo'>{t(copy.api)}</a>
      </p>
      <p>
        <a href='/live'>{t(copy.live)}</a>
      </p>
      <p>
        <a href='/bus'>try the process event bus</a>
      </p>
      <p>
        <a href='/database'>{t(copy.database)}</a>
      </p>
      <p>
        <a href='/assets'>{t(copy.assets)}</a>
      </p>
      <button id='party'>{t(copy.party)}</button>
      {t(copy.markdown)}
      <textarea id='text' />
      <div id='preview' />
    </>
  )
}
