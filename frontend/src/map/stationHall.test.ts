import { expect, test } from 'vitest'

import { goal, shownTime, StationHall } from './stationHall'

test('the board shows minutes and seconds', () => {
  expect(shownTime(80)).toEqual([1, 2, 0])
  expect(shownTime(59.2)).toEqual([1, 0, 0])
  expect(shownTime(0.4)).toEqual([0, 0, 1])
  expect(goal({ to: 'Mühlhausen Nord', west: false })).toBe('MÜHLHAUSEN NORD')
  expect(goal({ to: null, west: true })).toBe('NACH WESTEN')
})

test('the counter and every corner can be reached from the door', () => {
  const hall = new StationHall(),
    seen = new Set<string>(),
    open: [number, number][] = [[hall.door, hall.h - 1]]
  let counter = false
  while (open.length) {
    const [x, y] = open.pop()!,
      name = `${x},${y}`
    if (seen.has(name) || y >= hall.h || hall.blocked(x, y)) continue
    seen.add(name)
    counter ||= hall.atCounter(x, y)
    open.push([x + 2, y], [x - 2, y], [x, y + 2], [x, y - 2])
  }
  expect(counter).toBe(true)
  // All of the free floor belongs together.
  for (let x = 6; x < hall.w; x += 2)
    for (let y = 5; y < hall.h; y += 2)
      if (!hall.blocked(x, y)) expect(seen.has(`${x},${y}`)).toBe(true)
})
