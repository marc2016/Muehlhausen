import { beforeEach, expect, test, vi } from 'vitest'

import { type KindName, KINDS } from '../vehicles/kinds'
import { layers, rideKind, setLayer } from './filter'

beforeEach(() => {
  const kept = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => kept.set(key, value),
  })
})

test('at first the maps show places but no vehicles', () => {
  expect([...layers()]).toEqual(['places'])
})

test('the choice is kept, also when nothing is left', () => {
  setLayer('police', true)
  expect([...setLayer('places', false)]).toEqual(['police'])
  expect([...layers()]).toEqual(['police'])
  setLayer('police', false)
  expect(layers().size).toBe(0)
})

test('everything with a driver is in the filter, trailers are not', () => {
  expect(rideKind('policeVan')).toBe('police')
  expect(rideKind('fire')).toBe('fire')
  expect(rideKind('tipper')).toBeUndefined()
  for (const kind of Object.keys(KINDS) as KindName[])
    if ((KINDS[kind] as { beacons?: unknown }).beacons)
      expect(rideKind(kind), kind).toBeDefined()
})
