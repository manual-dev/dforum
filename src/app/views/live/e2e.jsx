import { expect, test } from '@playwright/test'

test('live action morphs publisher and subscribers', async ({
  browser
}) => {
  const publisher = await browser.newPage()
  const subscriber = await browser.newPage()
  const publisherTime = publisher.getByText('this page rendered at')
  const subscriberTime = subscriber.getByText('this page rendered at')

  let apiRequests = 0
  let publisherSockets = 0

  publisher.on('request', (request) => {
    if (new URL(request.url()).pathname === '/api') {
      apiRequests += 1
    }
  })

  publisher.on('websocket', () => {
    publisherSockets += 1
  })

  await publisher.goto('/live')
  await subscriber.goto('/live')

  const previousPublisherTime = await publisherTime.textContent()
  const previousSubscriberTime = await subscriberTime.textContent()

  await publisher.evaluate(() => {
    window.frameworkScriptBeforeMorph = document.querySelector(
      'app-assets script'
    )
  })

  await publisher
    .getByRole('button', { name: 'refresh all open tabs' })
    .click()

  await expect(publisher).toHaveURL('http://127.0.0.1:3030/live')
  await expect(publisherTime).not.toHaveText(previousPublisherTime)
  await expect(subscriberTime).not.toHaveText(previousSubscriberTime)
  expect(apiRequests).toBe(1)
  expect(publisherSockets).toBe(1)
  expect(
    await publisher.evaluate(
      () =>
        document.querySelector('app-assets script') ===
        window.frameworkScriptBeforeMorph
    )
  ).toBe(true)

  const nextPublisherTime = await publisherTime.textContent()

  await publisher
    .getByRole('button', { name: 'refresh all open tabs' })
    .click()

  await expect(publisherTime).not.toHaveText(nextPublisherTime)
  expect(apiRequests).toBe(2)
  expect(publisherSockets).toBe(1)
})

test('live action redirects back when javascript is disabled', async ({
  browser
}) => {
  const page = await browser.newPage({ javaScriptEnabled: false })

  let pageRequests = 0

  page.on('request', (request) => {
    if (
      request.method() === 'GET' &&
      new URL(request.url()).pathname === '/live'
    ) {
      pageRequests += 1
    }
  })

  await page.goto('/live')
  await page
    .getByRole('button', { name: 'refresh all open tabs' })
    .click()

  await expect(page).toHaveURL('http://127.0.0.1:3030/live')
  await expect(
    page.getByRole('heading', { level: 1, name: 'live updates' })
  ).toBeVisible()

  expect(pageRequests).toBe(2)
})
