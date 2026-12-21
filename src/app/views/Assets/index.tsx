import { t } from '#i18n'
import copy from './copy.js'
import poster from './poster.svg'

export const route = '/assets'

export default () => (
  <article class='asset-demo'>
    <h1>{t(copy.title)}</h1>
    <p>{t(copy.description)}</p>
    <img
      class='poster'
      src={poster}
      alt={t(copy.imageAlt)}
    />
    <section class='pattern'>
      <h2>{t(copy.backgroundTitle)}</h2>
      <p>{t(copy.backgroundDescription)}</p>
    </section>
  </article>
)
