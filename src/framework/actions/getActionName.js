import path from 'node:path'
import { fileURLToPath } from 'node:url'

const appDirectory = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../app'
)

export default function getActionName(file, name) {
  const scope = path
    .relative(appDirectory, path.dirname(file))
    .split(path.sep)
    .join('/')

  return `${scope}/${name}`
}
