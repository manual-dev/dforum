import { registerFile } from './registry.js'
import { MIME_TYPE_BY_EXTENSION } from './types.js'

import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export function registerBuiltFiles(outputFiles) {
  for (const file of outputFiles) {
    const mimeType = MIME_TYPE_BY_EXTENSION.get(path.extname(file.path))

    if (mimeType) {
      registerFile({
        id: path.basename(file.path),
        content: file.contents,
        mimeType
      })
    }
  }
}

export function loadAsset(url) {
  const file = fileURLToPath(url)
  const content = readFileSync(file)
  const extension = path.extname(file)
  const id = `${createHash('sha256').update(content).digest('hex').slice(0, 16)}${extension}`

  registerFile({
    id,
    content,
    mimeType: MIME_TYPE_BY_EXTENSION.get(extension)
  })

  return {
    format: 'module',
    shortCircuit: true,
    source: `export default ${JSON.stringify(`/public/file/${id}`)}`
  }
}
