import Home from './Document/Home/index.jsx'
import NotFound from './Document/NotFound/index.jsx'

export default {
  '/': {
    View: Home,
    status: 200
  },
  '/*': {
    View: NotFound,
    status: 404
  }
}
