import Api from './views/Api/index.jsx'
import Assets from './views/Assets/index.jsx'
import Bus from './views/Bus/index.jsx'
import Database from './views/Database/index.jsx'
import DatabaseRows from './views/Database/Rows/index.jsx'
import DatabaseRun from './views/Database/Run/index.jsx'
import Home from './views/Home/index.jsx'
import Live from './views/Live/index.jsx'

export default {
  '/': Home,
  '/database': Database,
  '/database/rows': DatabaseRows,
  '/database/run': DatabaseRun,
  '/assets': Assets,
  '/api-demo': Api,
  '/bus': Bus,
  '/live': Live
}
