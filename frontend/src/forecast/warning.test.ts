import { expect, test } from 'vitest'

import type { Change } from './forecast'
import { Warning } from './warning'

const change = (more: Partial<Change> = {}): Change => ({
  begins: true,
  kind: 'gewitter',
  clock: new Date(0),
  minutes: 10,
  ...more,
})

test('a thunderstorm is told once, ten minutes ahead', () => {
  const warning = new Warning()
  expect(warning.update(change({ minutes: 40 }))).toBeUndefined()
  expect(warning.update(change())).toBe('In 10 Minuten zieht ein Gewitter auf.')
  expect(warning.update(change({ minutes: 9 }))).toBeUndefined()
  expect(warning.update(change({ minutes: 11 }))).toBeUndefined()
})

test('the warning goes when the weather is there or does not come', () => {
  const warning = new Warning()
  warning.update(change())
  expect(warning.update(change({ begins: false }))).toBeNull()
  expect(warning.update(change({ begins: false }))).toBeUndefined()
  expect(warning.update(change({ kind: 'schnee', minutes: 1 }))).toBe(
    'In einer Minute fängt es an zu schneien.',
  )
  expect(warning.update(null)).toBeNull()
})

test('a drizzle is not worth a word', () => {
  expect(new Warning().update(change({ kind: 'niesel' }))).toBeUndefined()
})
