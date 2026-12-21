import Api from './views/Api/index.tsx'
import Assets from './views/Assets/index.tsx'
import Database from './views/Database/index.tsx'
import DatabaseRows from './views/Database/Rows/index.tsx'
import DatabaseRun from './views/Database/Run/index.tsx'
import Home from './views/Home/index.tsx'
import Live from './views/Live/index.tsx'
import Media from './views/Media/index.tsx'


export default {
  '/': Home,
  '/database': Database,
  '/database/rows': DatabaseRows,
  '/database/run': DatabaseRun,
  '/assets': Assets,
  '/api-demo': Api,
  '/live': Live,
  '/media-demo': Media
}
