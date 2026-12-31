import { expect, test } from '@playwright/test'

import { listen, start } from './game'

test('the list below the bag shows tasks and leads to one', async ({
  page,
}) => {
  const errors = listen(page)
  await start(page)
  const list = page.getByRole('dialog', { name: 'Aufgaben' }),
    button = page.locator('[data-quick=todo]')
  const [bag, below] = await Promise.all([
    page.locator('.play-open').boundingBox(),
    button.boundingBox(),
  ])
  expect(below!.y).toBeGreaterThanOrEqual(bag!.y + bag!.height)
  await expect(button.locator('b')).not.toBeEmpty()
  await button.tap()
  await expect(list.locator('li').first()).toBeVisible()
  await expect(list).toContainText('Getreide dreschen')
  await list
    .locator('li', { hasText: 'Getreide dreschen' })
    .getByRole('button', { name: 'Hinführen' })
    .tap()
  await expect(list).toBeHidden()
  await expect(page.locator('.play-goal')).toHaveText('Getreide dreschen')
  // Only one of the two windows is open at a time.
  await page.keyboard.press('j')
  await expect(list).toBeVisible()
  await page.keyboard.press('q')
  await expect(list).toBeHidden()
  await expect(page.getByRole('dialog', { name: 'Tasche' })).toBeVisible()
  expect(errors).toEqual([])
})
