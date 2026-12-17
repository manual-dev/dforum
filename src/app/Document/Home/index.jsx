import { party } from './browser.jsx'
import style from './style.css'

export default function Home() {
  return (
    <>
      <h1 class={style.title}>dforum</h1>
      <p>a most excellent and manually coded forum software.</p>
      <p>
        <a href='/actions'>try the actions form</a>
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
