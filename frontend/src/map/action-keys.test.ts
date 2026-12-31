import { expect, test } from 'vitest'

import { actionKeys } from './action-keys'

test('what can be done here gets one key after the other', () => {
  expect(actionKeys([{}, {}, {}])).toEqual(['E', 'F', 'R'])
})

test('an action with its own key keeps it, also behind others', () => {
  // In a tractor with a trailer: unhitch, lower, horn, get out.
  expect(
    actionKeys([{ key: 'F' }, { key: 'G' }, { key: 'H' }, { key: 'E' }]),
  ).toEqual(['F', 'G', 'H', 'E'])
  expect(actionKeys([{}, { key: 'E' }])).toEqual(['F', 'E'])
})

test('no key does two things at once', () => {
  const keys = actionKeys([{ key: 'F' }, { key: 'F' }, { key: 'E' }, {}])
  expect(keys).toEqual(['F', 'R', 'E', 'X'])
})
