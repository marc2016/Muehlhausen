import { beforeEach, expect, test, vi } from 'vitest'

import { addApp, allApps, waiting } from './apps'
import { addHandy, choices, choose, chosen } from './quick'

const kept = new Map<string, string>()
beforeEach(() => {
  kept.clear()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => kept.set(key, value),
  })
})

const app = (order: number, id: string, count?: number) => ({
  id,
  order,
  label: () => id,
  icon: () => '',
  colour: '#fff',
  run: () => {},
  ...(count !== undefined && { count: () => count }),
})

test('apps stand in their order, say what waits and can be taken away', () => {
  const removeB = addApp(app(2, 'b', 3)),
    removeA = addApp(app(1, 'a', 2)),
    removeC = addApp(app(3, 'c'))
  expect(allApps().map(({ id }) => id)).toEqual(['a', 'b', 'c'])
  expect(waiting()).toBe(5)
  removeA()
  removeC()
  expect(allApps().map(({ id }) => id)).toEqual(['b'])
  removeB()
})

test('an old app does not take a new one of the same name with it', () => {
  const removeOld = addApp(app(1, 'chat')),
    removeNew = addApp(app(1, 'chat'))
  removeOld()
  expect(allApps()).toHaveLength(1)
  removeNew()
})

test('the tasks have a quick button at first, and it can go', () => {
  expect(chosen()).toEqual(['todo'])
  choose('todo', false)
  expect(chosen()).toEqual([])
})

test('no more than three quick buttons can be chosen', () => {
  for (const id of ['skates', 'skateboard']) expect(choose(id, true)).toBe(true)
  expect(choose('torch', true)).toBe(false)
  expect(chosen()).toEqual(['todo', 'skates', 'skateboard'])
  choose('skates', false)
  expect(choose('torch', true)).toBe(true)
  expect(chosen()).toEqual(['todo', 'skateboard', 'torch'])
})

test('damaged choices in the browser do no harm', () => {
  kept.set('muehlhausen.quick', ',torch,torch,a,b,c')
  expect(chosen()).toEqual(['torch', 'a', 'b'])
})

test('apps and what is in the bag can be chosen', () => {
  const removeApp = addApp(app(1, 'map')),
    removeThing = addHandy({
      id: 'skates',
      label: 'Inliner',
      picture: () => null!,
      on: () => false,
      run: () => {},
    })
  expect(choices().map(({ label }) => label)).toEqual(['map', 'Inliner'])
  removeApp()
  removeThing()
  expect(choices()).toEqual([])
})
