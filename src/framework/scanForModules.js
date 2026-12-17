import { globSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const directory = path.dirname(fileURLToPath(import.meta.url))
const appDirectory = path.resolve(directory, '../app')

export default function scanForModules(name) {
  const appModules = globSync(`**/${name}`, {
    cwd: appDirectory
  }).map((file) => path.resolve(appDirectory, file))

  const builtinModules = globSync(`**/builtin*/**/${name}`, {
    cwd: directory
  }).map((file) => path.resolve(directory, file))

  return [...appModules, ...builtinModules]
}
