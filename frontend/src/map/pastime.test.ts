import { expect, test } from 'vitest'

import { POSES } from '../camp/camp'
import { P } from './art'
import { ASLEEP, BORED, Pastime, READS, TIRED } from './pastime'
import { resting } from './pastimeArt'

const wait = (pastime: Pastime, seconds: number) => {
  for (let i = 0; i < seconds * 10; i++) pastime.update(0.1, true)
}

test('whoever sits for a while reads, nods off and reads on', () => {
  const pastime = new Pastime()
  wait(pastime, READS - 1)
  expect(pastime.pose).toBeUndefined()
  wait(pastime, 2)
  expect(pastime.pose).toBe(POSES.read)
  wait(pastime, TIRED)
  expect(pastime.pose).toBe(POSES.nod)
  expect(pastime.reading).toBe(true)
  wait(pastime, ASLEEP)
  expect(pastime.pose).toBe(POSES.read)
})

test('a book that was put away stays away, and its reader nods off without it', () => {
  const pastime = new Pastime()
  pastime.toggle()
  expect(pastime.pose).toBe(POSES.read)
  pastime.toggle()
  wait(pastime, BORED - 1)
  expect(pastime.pose).toBeUndefined()
  wait(pastime, 2)
  expect(pastime.pose).toBe(POSES.doze)
  // The button wakes the sleeper up, with the book in hand.
  pastime.toggle()
  expect(pastime.pose).toBe(POSES.read)
})

test('getting up ends it all', () => {
  const pastime = new Pastime()
  pastime.toggle()
  pastime.toggle()
  pastime.update(0.1, false)
  expect(pastime.pose).toBeUndefined()
  wait(pastime, READS + 1)
  expect(pastime.pose).toBe(POSES.read)
})

test('the book is taken out, its pages turn, and sleepers breathe', () => {
  const pictures = (pose: number, times: number[]) =>
    new Set(times.map((t) => resting(P.du, pose, t, 0))).size
  expect(pictures(POSES.read, [0.1, 0.4, 1, 5.1, 5.3])).toBe(5)
  expect(pictures(POSES.doze, [0.1, 1.5, 3])).toBe(3)
  // Each is drawn only once.
  expect(resting(P.du, POSES.nod, 2, 0)).toBe(resting(P.du, POSES.nod, 2.1, 0))
  // The same height as somebody who only sits, so that the feet stay where they are.
  expect(resting(P.du, POSES.read, 1, 0)!.h).toBe(
    resting(P.du, POSES.doze, 1, 0)!.h,
  )
})
