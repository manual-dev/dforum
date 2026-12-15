import { expect, test } from '@playwright/test'

test('unknown routes render the not found page', async ({ page }) => {
  const response = await page.goto('/missing')

  expect(response?.status()).toBe(404)
  await expect(
    page.getByRole('heading', { level: 1, name: 'page not found' })
  ).toBeVisible()
})
