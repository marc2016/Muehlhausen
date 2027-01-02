import { expect, test } from 'vitest'

import { Fresh } from './fresh'

const task = { id: 'a', title: 'Gully frei machen', text: '' }

test('a task that comes up later is told once, one that is always there never', () => {
  const fresh = new Fresh()
  expect(fresh.update(0, [])).toEqual([])
  const open = [task, { ...task, id: 'b', always: true }]
  expect(fresh.update(20, open).map(({ id }) => id)).toEqual(['a'])
  expect(fresh.update(21, open)).toEqual([])
})
