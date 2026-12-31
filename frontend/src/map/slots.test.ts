import { expect, test } from 'vitest'

import { PAGE, Slots } from './slots'

function pages() {
  let now = 0
  const open = new Set<number>(),
    left: string[] = [],
    slots = new Slots<string>(
      {
        open: (page) => open.add(page),
        close: (page) => open.delete(page),
        leave: (what) => left.push(what),
      },
      () => now,
    )
  return { slots, open, left, wait: (ms: number) => (now += ms) }
}

test('pictures on one page do not overlap and stay on it', () => {
  const { slots } = pages(),
    taken = Array.from({ length: 300 }, (_, i) => {
      const w = 10 + ((i * 37) % 120),
        h = 10 + ((i * 53) % 90),
        { slot } = slots.take(`${i}`, w, h)!
      expect(slot.w).toBeGreaterThanOrEqual(w)
      expect(slot.h).toBeGreaterThanOrEqual(h)
      expect(slot.x + slot.w).toBeLessThanOrEqual(PAGE)
      expect(slot.y + slot.h).toBeLessThanOrEqual(PAGE)
      return slot
    })
  for (const [i, a] of taken.entries())
    for (const b of taken.slice(i + 1))
      expect(
        a.page !== b.page ||
          a.x + a.w <= b.x ||
          b.x + b.w <= a.x ||
          a.y + a.h <= b.y ||
          b.y + b.h <= a.y,
      ).toBe(true)
})

test('the steps of someone who walks are filled in only once', () => {
  const { slots, open, wait } = pages()
  let fresh = 0
  for (let i = 0; i < 400; i++) {
    if (slots.take(`step ${i % 4}`, 40, 66)!.fresh) fresh++
    if (i) slots.release(`step ${(i - 1) % 4}`)
    wait(150)
    slots.sweep()
  }
  expect(fresh).toBe(4)
  expect(open.size).toBe(1)
})

test('what nobody shows leaves after a while, and empty pages go with it', () => {
  const { slots, open, left, wait } = pages()
  for (let i = 0; i < 40; i++) slots.take(`${i}`, 200, 200)
  expect(open.size).toBe(3)
  for (let i = 1; i < 40; i++) slots.release(`${i}`)
  wait(60_000)
  slots.sweep()
  expect(left).toHaveLength(39)
  expect(open.size).toBe(1)
  expect(slots.used).toBe(1)
})

test('the pages stay few while ever new pictures come', () => {
  const { slots, open, wait } = pages()
  for (let i = 0; i < 2000; i++) {
    slots.take(`${i}`, 250, 250)
    slots.release(`${i}`)
    wait(1)
  }
  expect(open.size).toBeLessThanOrEqual(6)
})

test('a picture that is too large gets no slot', () => {
  expect(pages().slots.take('barn', 400, 100)).toBeNull()
})
