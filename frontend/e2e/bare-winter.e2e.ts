import { expect, test } from '@playwright/test'

import { listen, start } from './game'

const at = (place: { x: number; y: number }, device?: string) => ({
  revision: 0,
  finds: [],
  errands: { done: [1, 0, 0], active: null },
  place,
  device,
})

for (const snow of ['taut', 'keiner'])
  test(`in winter nobody gets on a sled while ${snow === 'taut' ? 'the snow melts' : 'there is no snow'}`, async ({
    page,
  }) => {
    const errors = listen(page)
    await page.addInitScript(
      (game) => localStorage.setItem('muehlhausen.game', JSON.stringify(game)),
      at({ x: 10240, y: 4608 }, 'sled'),
    )
    await start(page, `/?datum=2027-01-10T14:00&wetter=sonne&schnee=${snow}`)
    await page.getByRole('button', { name: 'Aufsteigen' }).click()
    await expect(page.getByText('Zum Rodeln braucht es Schnee')).toBeVisible()
    expect(errors).toEqual([])
  })
