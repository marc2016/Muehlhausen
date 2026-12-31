import { beforeEach, expect, test, vi } from 'vitest'

import { hiddenDisplays, setDisplay } from './displays'
import { addTile, allTiles } from './tiles'

const kept = new Map<string, string>()
beforeEach(() => {
  kept.clear()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => kept.set(key, value),
  })
})

test('everything is shown at first', () => {
  expect([...hiddenDisplays()]).toEqual([])
})

test('a hidden display stays hidden until it is shown again', () => {
  setDisplay('map', false)
  setDisplay('way', false)
  expect([...hiddenDisplays()]).toEqual(['map', 'way'])
  setDisplay('map', true)
  expect([...hiddenDisplays()]).toEqual(['way'])
})

test('unknown names in the browser do no harm', () => {
  kept.set('muehlhausen.hidden', 'radar,help')
  expect([...hiddenDisplays()]).toEqual(['help'])
})

test('tiles stand in their order and can be taken away', () => {
  const tile = (order: number, label: string) => ({
      order,
      label: () => label,
      icon: () => '',
      run: () => {},
    }),
    removeB = addTile(tile(2, 'b')),
    removeA = addTile(tile(1, 'a'))
  expect(allTiles().map(({ label }) => label())).toEqual(['a', 'b'])
  removeA()
  expect(allTiles().map(({ label }) => label())).toEqual(['b'])
  removeB()
})
