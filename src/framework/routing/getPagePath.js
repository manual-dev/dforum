export default function getPagePath({ pathname }) {
  let end = pathname.length

  while (end > 1 && pathname[end - 1] === '/') {
    end--
  }

  return pathname.slice(0, end)
}
