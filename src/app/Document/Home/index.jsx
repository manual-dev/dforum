import { party } from './browser.jsx'
import style from './style.css'

export default function Home() {
  return (
    <>
      <h1 class={style.title}>dforum</h1>
      <p>a most excellent and manually coded forum software.</p>
      <button onclick={party}>Party!</button>
    </>
  )
}
