import { expect, test } from 'vitest'

import { sentence } from './sentence'

const entry = {
  id: 1,
  at: '2026-12-31T10:00:00Z',
  actor: 'Marc',
  target: 'Anna',
  detail: null,
}

test('the log speaks in sentences', () => {
  expect(sentence({ ...entry, action: 'block' })).toBe(
    'Marc hat Anna gesperrt.',
  )
  expect(sentence({ ...entry, action: 'mute', detail: '60' })).toBe(
    'Marc hat Anna für 1 Stunde stummgeschaltet.',
  )
  expect(sentence({ ...entry, action: 'role', detail: 'moderator' })).toBe(
    'Marc hat Anna die Rolle Moderator gegeben.',
  )
  expect(sentence({ ...entry, action: 'weather', detail: 'regen' })).toBe(
    'Marc hat das Wetter im Dorf auf „Regen“ gestellt.',
  )
  expect(
    sentence({ ...entry, action: 'letter', target: null, detail: 'Fest' }),
  ).toBe('Marc hat die E-Mail „Fest“ verschickt.')
})

test('it names nobody whose account is gone', () => {
  expect(sentence({ ...entry, action: 'sign-out', target: null })).toBe(
    'Marc hat ein gelöschtes Konto überall abgemeldet.',
  )
})
