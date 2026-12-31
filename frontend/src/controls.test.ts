import { afterEach, expect, test, vi } from 'vitest'

import { type Keys, setTankKeys, tankKeys, wheelOf } from './controls'

const NAMES = ['UP', 'DOWN', 'LEFT', 'RIGHT', 'W', 'A', 'S', 'D']
const hold = (...down: string[]) =>
  Object.fromEntries(
    NAMES.map((name) => [name, { isDown: down.includes(name) }]),
  ) as Keys

afterEach(() => {
  setTankKeys(false)
  vi.unstubAllGlobals()
})

test('the keys are a wheel only for who chose it', () => {
  expect(wheelOf(hold('W', 'A'))).toBeUndefined()
  setTankKeys(true)
  expect(wheelOf(hold('W', 'A'))).toEqual({ gas: 1, turn: -1 })
  expect(wheelOf(hold('DOWN', 'RIGHT'))).toEqual({ gas: -1, turn: 1 })
  expect(wheelOf(hold('D'))).toEqual({ gas: 0, turn: 1 })
  expect(wheelOf(hold())).toBeUndefined()
})

test('the browser remembers the choice', async () => {
  const kept = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => kept.set(key, value),
  })
  setTankKeys(true)
  expect(tankKeys()).toBe(true)
  vi.resetModules()
  expect((await import('./controls')).tankKeys()).toBe(true)
})
