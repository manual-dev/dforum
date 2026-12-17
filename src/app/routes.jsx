import Api from './Document/Api/index.jsx'
import Database from './Document/Database/index.jsx'
import DatabaseRows from './Document/Database/Rows/index.jsx'
import DatabaseRun from './Document/Database/Run/index.jsx'
import Home from './Document/Home/index.jsx'
import Live from './Document/Live/index.jsx'

export default {
  '/': Home,
  '/database': Database,
  '/database/rows': DatabaseRows,
  '/database/run': DatabaseRun,
  '/api-demo': Api,
  '/live': Live
}
