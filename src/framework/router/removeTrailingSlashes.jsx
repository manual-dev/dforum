const trailingSlashes = /\/+$/u

export default function removeTrailingSlashes(pathname) {
  return pathname.replace(trailingSlashes, '') || '/'
}
