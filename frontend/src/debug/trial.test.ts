import { beforeEach, expect, test, vi } from 'vitest'

import { onTrial, routeAt, sumUp, trialText } from './trial'

const kept = new Map<string, string>()
beforeEach(() => {
  kept.clear()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => kept.set(key, value),
    removeItem: (key: string) => kept.delete(key),
  })
})

test('the flight goes around at the same pace and comes back', () => {
  let [x, y] = routeAt(0)
  expect([x, y]).toEqual([866, 779])
  let far = 0
  for (let at = 0.1; at < 60; at += 0.1) {
    const [u, v] = routeAt(at)
    far += Math.hypot(u - x, v - y)
    expect(Math.hypot(u - x, v - y)).toBeLessThan(2.3)
    ;[x, y] = [u, v]
  }
  expect(far).toBeGreaterThan(1250)
})

test('sums up the frames near and far', () => {
  const sum = sumUp(Array(99).fill(10), [110])
  expect(sum.near).toBeCloseTo(100)
  expect(sum.wide).toBeCloseTo(9.09)
  expect(sum.fps).toBeCloseTo(90.91)
  expect([sum.most, sum.longest, sum.stutters]).toEqual([10, 110, 1])
})

test('tells when the browser has closed the page', () => {
  const text = trialText(
    [
      { size: 'full', broken: true },
      {
        size: 'half',
        ...sumUp([16, 17], [20]),
        screen: '585 x 1266',
        work: 7,
        heaviest: [['Boden', 3]],
        memory: 50 * 1024 * 1024,
        kept: 0,
      },
    ],
    'iPhone',
  )
  expect(text).toContain(
    'Gewitter, volle Auflösung:\n- Der Browser hat die Seite',
  )
  expect(text).toContain(
    'Gewitter, halbe Auflösung (585 x 1266):\n- 57 Bilder/s',
  )
  expect(text).toContain('Boden 3 ms')
  expect(text).toContain('Gerät: iPhone')
})

test('a measurement that was left long ago does not go on', () => {
  const state = (began: number) =>
    JSON.stringify({ began, halved: false, search: '', results: [] })
  kept.set('muehlhausen.trial', state(Date.now() - 60_000))
  expect(onTrial()).toBe(true)
  kept.set('muehlhausen.trial', state(Date.now() - 3_600_000))
  expect(onTrial()).toBe(false)
  expect(kept.size).toBe(0)
  kept.set('muehlhausen.trial', '{')
  expect(onTrial()).toBe(false)
})
