import { expect, test } from '@playwright/test'

test('the route stylesheet includes nested component styles', async ({
  page
}) => {
  await page.goto('/database/run')

  const stylesheets = await page
    .locator('main link[rel="stylesheet"]')
    .evaluateAll((links) =>
      links.map((link) => (link as HTMLLinkElement).href)
    )

  const responses = await Promise.all(
    stylesheets.map((stylesheet) => page.request.get(stylesheet))
  )

  const css = await Promise.all(
    responses.map((response) => response.text())
  )

  const contents = css.join('\n')

  expect(
    responses.every((response) => response.status() === 200)
  ).toBe(true)

  expect(contents).toContain('.main')
  expect(contents).toContain('.button')
  expect(contents).toContain('background: var(--button-background)')
})
