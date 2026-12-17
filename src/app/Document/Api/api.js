import { getContext } from '#http'

export function echo({ data }) {
  const { response } = getContext()

  response.writeHead(200, {
    'Content-Type': 'application/json; charset=utf-8'
  })

  response.end(JSON.stringify({ message: data.message }))
}
