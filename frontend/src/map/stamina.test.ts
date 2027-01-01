import { expect, test } from 'vitest'

import { SPRINT, Stamina } from './stamina'

/** Goes on for some seconds and says how many of them were sprinted. */
function run(
  stamina: Stamina,
  seconds: number,
  { moving = true, key = false, button = false } = {},
) {
  let sprinted = 0
  for (let i = 0; i < Math.round(seconds * 60); i++)
    if (stamina.update(1 / 60, moving, key, button) === SPRINT)
      sprinted += 1 / 60
  return sprinted
}

test('a sprint ends when the stamina is used up, and needs a rest', () => {
  const stamina = new Stamina()
  expect(run(stamina, 7, { key: true })).toBeCloseTo(6, 1)
  expect(stamina.tired).toBe(true)
  // Too early, although a little is back.
  expect(run(stamina, 1, { key: true })).toBe(0)
  run(stamina, 1.5)
  expect(run(stamina, 1, { key: true })).toBeCloseTo(1)
  run(stamina, 9)
  expect(stamina.level).toBe(1)
})

test('hungry, a sprint lasts half as long, also right after a rest', () => {
  const stamina = new Stamina()
  stamina.hungry = true
  expect(run(stamina, 4, { key: true })).toBeCloseTo(3, 1)
  stamina.rest(30)
  expect(run(stamina, 7, { key: true })).toBeCloseTo(6, 1)
})

test('standing still uses nothing up', () => {
  const stamina = new Stamina()
  expect(run(stamina, 3, { moving: false, key: true })).toBe(0)
  expect(stamina.level).toBe(1)
})

test('the button works held, and tapped until the player stops', () => {
  const stamina = new Stamina()
  run(stamina, 1, { button: true })
  expect(run(stamina, 1)).toBe(0)
  run(stamina, 0.1, { button: true })
  expect(run(stamina, 1)).toBeCloseTo(1)
  run(stamina, 0.1, { moving: false })
  expect(run(stamina, 1)).toBe(0)
  // A second tap ends it as well.
  run(stamina, 0.1, { button: true })
  run(stamina, 0.5)
  run(stamina, 0.1, { button: true })
  expect(run(stamina, 1)).toBe(0)
})

test('the bar is there only while something is used up', () => {
  const stamina = new Stamina(),
    drawn = () => {
      let count = 0
      stamina.bar(0, 0, 1, () => count++)
      return count
    }
  expect(drawn()).toBe(0)
  run(stamina, 1, { key: true })
  expect(drawn()).toBe(3)
})
