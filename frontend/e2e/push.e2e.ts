import { expect, test } from '@playwright/test'

import { listen, start } from './game'

// The small browser of the other tests refuses all notifications.
test.use({ channel: 'chromium' })

test('notifications also come while the game is closed', async ({
  page,
  context,
}) => {
  const errors = listen(page),
    asked: string[] = []
  await context.grantPermissions(['notifications'])
  // The browser of the test has no push service that it could ask.
  await page.addInitScript(() => {
    let given: object | null = null
    PushManager.prototype.getSubscription = () =>
      Promise.resolve(given as PushSubscription | null)
    PushManager.prototype.subscribe = (options) =>
      Promise.resolve(
        (given = {
          options: { applicationServerKey: options!.applicationServerKey },
          unsubscribe: () => Promise.resolve(!(given = null)),
          toJSON: () => ({
            endpoint: 'https://web.push.apple.com/a',
            keys: { p256dh: 'p', auth: 'a' },
          }),
        }) as unknown as PushSubscription,
      )
  })
  await page.route('**/api/**', (route) => {
    const request = route.request(),
      path = new URL(request.url()).pathname
    if (path === '/api/account')
      return route.fulfill({
        json: {
          registration: true,
          mail: false,
          account: { id: 1, name: 'Anna', role: 'player', hasAddress: true },
        },
      })
    if (path === '/api/account/avatar')
      return route.fulfill({ json: { skin: 1 } })
    if (path === '/api/push') {
      if (request.method() === 'GET')
        return route.fulfill({ json: { key: 'AQID' } })
      const { arrivals, messages } = request.postDataJSON() ?? {}
      asked.push(`${request.method()} ${arrivals} ${messages}`)
      return route.fulfill({ status: 204 })
    }
    return route.fulfill({ status: 404, json: {} })
  })
  await start(page)
  await page.locator('.phone-open').tap()
  await page.locator('.phone [data-app=options]').tap()
  const here = page.getByRole('switch', { name: 'Auf diesem Gerät' })
  await expect(here).toHaveAttribute('aria-checked', 'false')
  await here.tap()
  await expect(here).toHaveAttribute('aria-checked', 'true')
  await page.getByRole('switch', { name: 'Freunde kommen ins Dorf' }).tap()
  await expect.poll(() => asked).toEqual(['PUT true true', 'PUT false true'])

  // The push service hands something to the worker.
  const devtools = await context.newCDPSession(page)
  const registered = new Promise<string>((found) =>
    devtools.on('ServiceWorker.workerRegistrationUpdated', (event) => {
      if (event.registrations[0]) found(event.registrations[0].registrationId)
    }),
  )
  await devtools.send('ServiceWorker.enable')
  await devtools.send('ServiceWorker.deliverPushMessage', {
    origin: new URL(page.url()).origin,
    registrationId: await registered,
    data: JSON.stringify({ title: 'Ben schreibt', body: 'Kommst du?' }),
  })
  await expect
    .poll(() =>
      page.evaluate(async () =>
        (await (await navigator.serviceWorker.ready).getNotifications()).map(
          ({ title, body }) => `${title}: ${body}`,
        ),
      ),
    )
    .toEqual(['Ben schreibt: Kommst du?'])

  await here.tap()
  await expect(here).toHaveAttribute('aria-checked', 'false')
  expect(asked.at(-1)).toMatch(/^DELETE/)
  expect(errors).toEqual([])
})
