import { expect, test } from '@playwright/test'

test('document loads the app-wide stylesheet', async ({ page }) => {
  await page.goto('/')

  await expect(page.locator('html')).toHaveCSS(
    'color-scheme',
    'light'
  )
})
