import { expect, test } from '@playwright/test'

import { listen, start } from './game'

test('one can sit in on a lesson of the school and put up a hand', async ({
  page,
}) => {
  const errors = listen(page),
    shoot = async (name: string) => {
      if (process.env.SHOT)
        await page.screenshot({ path: `${process.env.SHOT}-${name}.png` })
    }
  await page.addInitScript(
    (game) => localStorage.setItem('muehlhausen.game', JSON.stringify(game)),
    {
      revision: 0,
      finds: [],
      errands: { done: [1, 0, 0], active: null },
      place: { x: 1341, y: 5592 },
      device: null,
    },
  )
  await start(
    page,
    `/?datum=${process.env.WHEN ?? '2027-06-10T08:10'}&wetter=sonne`,
  )
  await page.waitForTimeout(1500)
  await shoot('hof')
  await page.keyboard.down('ArrowUp')
  await expect(page.getByText('Osterfeldschule.')).toBeVisible({
    timeout: 15_000,
  })
  await shoot('drinnen')
  const button = (name: string) => page.getByRole('button', { name }),
    hold = async (key: string, seconds: number) => {
      await page.keyboard.down(key)
      await page.waitForTimeout(seconds * 1000)
      await page.keyboard.up(key)
    }
  // Through the hall and the corridor to the classroom in front on the right
  await page.waitForTimeout(1300)
  await page.keyboard.up('ArrowUp')
  await shoot('flur')
  await hold('ArrowRight', 0.1)
  await expect(button('Springen')).toBeVisible()
  expect(errors).toEqual([])
})

test('in the evening the school is dark and its door is locked', async ({
  page,
}) => {
  const errors = listen(page)
  await page.addInitScript(
    (game) => localStorage.setItem('muehlhausen.game', JSON.stringify(game)),
    {
      revision: 0,
      finds: [],
      errands: { done: [1, 0, 0], active: null },
      place: { x: 1341, y: 5592 },
      device: null,
    },
  )
  await start(page, '/?datum=2027-01-14T19:30&wetter=sonne')
  await page.waitForTimeout(1500)
  await page.keyboard.down('ArrowUp')
  await expect(page.getByText('Die Tür ist zu.')).toBeVisible({
    timeout: 15_000,
  })
  await page.waitForTimeout(1000)
  await page.keyboard.up('ArrowUp')
  if (process.env.SHOT)
    await page.screenshot({ path: `${process.env.SHOT}-abend.png` })
  await expect(page.getByText('Osterfeldschule.')).toHaveCount(0)
  expect(errors).toEqual([])
})
