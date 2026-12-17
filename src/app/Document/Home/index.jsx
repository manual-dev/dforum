import css from './style'

import confetti from 'canvas-confetti'

function party() {
  confetti()
  console.log('party!')
  document.documentElement.dataset.party = 'ready'
}

export default function Home() {
  return (
    <>
      <h1 class={css.title}>dforum</h1>
      <p>a most excellent and manually coded forum software.</p>
      <p>
        <a href='/api-demo'>try the api form</a>
      </p>
      <p>
        <a href='/live'>try live updates</a>
      </p>
      <p>
        <a href='/database'>try the database</a>
      </p>
      <button onclick={party}>Party!</button>
    </>
  )
}
