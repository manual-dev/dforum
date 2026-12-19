import { expect, test } from '@playwright/test'

test('home page loads assets and dispatches browser events', async ({
  page
}) => {
  const response = await page.goto('/')

  expect(response?.status()).toBe(200)
  await expect(
    page.getByRole('heading', { level: 1, name: 'dforum' })
  ).toBeVisible()

  const scriptUrl = await page
    .locator('main script[type="module"]')
    .getAttribute('src')

  expect(scriptUrl).toContain('/static/')

  const script = await page.request.get(scriptUrl)

  expect(script.status()).toBe(200)
  expect(script.headers()['content-type']).toContain(
    'text/javascript'
  )

  expect(script.headers()['cache-control']).toContain('immutable')

  await page.getByRole('button', { name: 'Party!' }).click()
  await expect(page.locator('html')).toHaveAttribute(
    'data-party',
    'ready'
  )

  await page.locator('#text').fill('# markdown works')
  await expect(page.locator('#preview h1')).toHaveText(
    'markdown works'
  )

  const stylesheets = await page
    .locator('link[rel="stylesheet"]')
    .evaluateAll((links) =>
      links
        .map((link) => (link as HTMLLinkElement).href)
        .filter((href) => href.includes('/static/'))
    )

  expect(stylesheets).toHaveLength(2)

  for (const href of stylesheets) {
    expect(new URL(href).pathname).toContain('/static/')

    const stylesheet = await page.request.get(href)

    expect(stylesheet.status()).toBe(200)
    expect(stylesheet.headers()['cache-control']).toContain(
      'immutable'
    )
  }

  const contents = await Promise.all(
    stylesheets.map(async (href) =>
      (await page.request.get(href)).text()
    )
  )

  expect(contents.some((content) => content.includes('.title'))).toBe(
    true
  )
})
