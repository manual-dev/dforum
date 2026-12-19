import { expect, test } from '@playwright/test'

test('regular links load the destination once and morph the document', async ({
  page
}) => {
  const requests = new Map()

  page.on('request', (request) => {
    const url = new URL(request.url())

    if (
      request.method() === 'GET' &&
      url.origin === 'http://127.0.0.1:3030'
    ) {
      requests.set(
        url.pathname,
        (requests.get(url.pathname) ?? 0) + 1
      )
    }
  })

  await page.goto('/')
  await page.evaluate(() => {
    window.documentBeforeNavigation = document
  })

  await page.getByRole('link', { name: 'try the database' }).click()
  await expect(
    page.getByRole('heading', { level: 1, name: 'database' })
  ).toBeVisible()

  const rowsResponse = page.waitForResponse(
    (response) =>
      new URL(response.url()).pathname === '/database/rows'
  )

  await page
    .getByRole('link', { name: 'show rows from a query' })
    .click()

  expect((await rowsResponse).status()).toBe(200)

  await expect(
    page.getByRole('heading', { level: 1, name: 'database rows' })
  ).toBeVisible()

  await page.getByRole('link', { name: '← database' }).click()
  await expect(
    page.getByRole('heading', { level: 1, name: 'database' })
  ).toBeVisible()

  await page.getByRole('link', { name: 'show home' }).click()
  await expect(
    page.getByRole('heading', { level: 1, name: 'dforum' })
  ).toBeVisible()

  await page.getByRole('link', { name: 'try live updates' }).click()
  await expect(
    page.getByRole('heading', { level: 1, name: 'live updates' })
  ).toBeVisible()

  expect(requests.get('/database')).toBe(2)
  expect(requests.get('/database/rows')).toBe(1)
  expect(requests.get('/')).toBe(2)
  expect(requests.get('/live')).toBe(1)
  expect(
    await page.evaluate(
      () => window.documentBeforeNavigation === document
    )
  ).toBe(true)
})
