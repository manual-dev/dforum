import { expect, test } from '@playwright/test'
import { get } from 'node:http'

function getEarlyHints() {
  return new Promise((resolve, reject) => {
    let links

    const request = get(
      'http://127.0.0.1:3030/assets',
      (response) => {
        response.resume()
        response.on('end', () => resolve(links))
      }
    )

    request.on('information', (response) => {
      if (response.statusCode === 103) {
        links = response.headers.link
      }
    })

    request.on('error', reject)
  })
}

test('early hints preload the view image assets', async () => {
  const links = await getEarlyHints()

  expect(String(links)).toContain('as=image')
})
