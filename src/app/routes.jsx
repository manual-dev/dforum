import Api from './views/api/index.jsx'
import Database from './views/database/index.jsx'
import DatabaseRows from './views/database/rows/index.jsx'
import DatabaseRun from './views/database/run/index.jsx'
import Home from './views/home/index.jsx'
import Live from './views/live/index.jsx'

export default {
  '/': Home,
  '/database': Database,
  '/database/rows': DatabaseRows,
  '/database/run': DatabaseRun,
  '/api-demo': Api,
  '/live': Live
}
