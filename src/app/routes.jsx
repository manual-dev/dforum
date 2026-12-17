import Actions from './Document/Actions/index.jsx'
import Home from './Document/Home/index.jsx'
import Database from './Document/Database/index.jsx'
import Live from './Document/Live/index.jsx'

export default {
  '/': Home,
  '/database': Database,
  '/actions': Actions,
  '/live': Live
}
