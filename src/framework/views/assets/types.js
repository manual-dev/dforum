export const MIME_TYPE_BY_EXTENSION = new Map([
  ['.avif', 'image/avif'],
  ['.css', 'text/css; charset=utf-8'],
  ['.gif', 'image/gif'],
  ['.ico', 'image/vnd.microsoft.icon'],
  ['.jpeg', 'image/jpeg'],
  ['.jpg', 'image/jpeg'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.mp3', 'audio/mpeg'],
  ['.mp4', 'video/mp4'],
  ['.mov', 'video/quicktime'],
  ['.ogg', 'audio/ogg'],
  ['.otf', 'font/otf'],
  ['.pdf', 'application/pdf'],
  ['.png', 'image/png'],
  ['.svg', 'image/svg+xml'],
  ['.ttf', 'font/ttf'],
  ['.vtt', 'text/vtt; charset=utf-8'],
  ['.wav', 'audio/wav'],
  ['.webm', 'video/webm'],
  ['.webp', 'image/webp'],
  ['.wasm', 'application/wasm'],
  ['.woff', 'font/woff'],
  ['.woff2', 'font/woff2'],
  ['.xml', 'application/xml; charset=utf-8']
])

export const ASSET_MIME_TYPE_BY_EXTENSION = new Map(
  [...MIME_TYPE_BY_EXTENSION].filter(
    ([extension]) => extension !== '.css' && extension !== '.js'
  )
)

export const ASSET_LOADER = Object.fromEntries(
  [...ASSET_MIME_TYPE_BY_EXTENSION.keys()].map((extension) => [
    extension,
    'file'
  ])
)
