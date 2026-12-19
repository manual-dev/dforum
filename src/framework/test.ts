import { buildServerEntry } from './build.ts'

import { spawnSync } from 'node:child_process'
import { globSync, mkdirSync } from 'node:fs'
import path from 'node:path'

const cacheDirectory = path.resolve('node_modules/.cache/dforum')

mkdirSync(cacheDirectory, { recursive: true })

const testFiles = globSync('src/**/*.unit.test.{jsx,tsx}').sort()
const builtFiles: string[] = []

for (const [index, file] of testFiles.entries()) {
  const outFile = path.join(cacheDirectory, `test-${index}.mjs`)

  await buildServerEntry(path.resolve(file), outFile)
  builtFiles.push(outFile)
}

const result = spawnSync(
  process.execPath,
  ['--test', ...builtFiles],
  { stdio: 'inherit' }
)

process.exitCode = result.status ?? 1
