import { expect, test } from '@playwright/test'

test('home page renders with its stylesheet', async ({ page }) => {
  const response = await page.goto('/')

  expect(response?.status()).toBe(200)
  await expect(
    page.getByRole('heading', { level: 1, name: 'dforum' })
  ).toBeVisible()

  const stylesheets = await page
    .locator('link[rel="stylesheet"]')
    .evaluateAll((links) =>
      links
        .map((link) => link.href)
        .filter((href) => href.includes('/public/stylesheet?id='))
    )

  expect(stylesheets).toHaveLength(2)

  for (const href of stylesheets) {
    expect(new URL(href).pathname).toBe('/public/stylesheet')
    expect(new URL(href).searchParams.get('id')).toBeTruthy()

    const stylesheet = await page.request.get(href)

    expect(stylesheet.status()).toBe(200)
    expect(stylesheet.headers()['cache-control']).toContain(
      'immutable'
    )
  }

  const pageStylesheet = await page.request.get(stylesheets[1])

  expect(await pageStylesheet.text()).toContain('.style_title')
})
