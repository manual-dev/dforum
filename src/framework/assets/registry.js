const assets = new Map()

export function getAsset(id) {
  return assets.get(id)
}

export function registerAsset(asset) {
  assets.set(asset.id, asset)
}
