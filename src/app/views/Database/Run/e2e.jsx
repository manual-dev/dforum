import { expect, test } from '@playwright/test'

test('the route stylesheet includes nested component styles', async ({
  page
}) => {
  await page.goto('/database/run')

  const stylesheet = await page
    .locator('main link[rel="stylesheet"]')
    .getAttribute('href')

  const response = await page.request.get(stylesheet)
  const css = await response.text()

  expect(response.status()).toBe(200)
  expect(css).toContain('.main')
  expect(css).toContain('.button')
  expect(css).toContain('background: var(--button-background)')
})
