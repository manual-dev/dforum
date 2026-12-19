const files = new Map()

export function getFile(id) {
  return files.get(id)
}

export function registerFile(file) {
  files.set(file.id, file)
}
