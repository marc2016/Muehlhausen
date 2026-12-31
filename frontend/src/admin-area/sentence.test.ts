import { expect, test } from 'vitest'

import { sentence } from './sentence'

const entry = {
  id: 1,
  at: '2026-12-31T10:00:00Z',
  area: 'admin' as const,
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
  expect(sentence({ ...entry, action: 'gift', detail: '1500' })).toBe(
    'Marc hat Anna 1.500 Taler geschenkt.',
  )
  expect(
    sentence({ ...entry, action: 'gift', detail: '5', target: 'Marc' }),
  ).toBe('Marc hat sich selbst 5 Taler geschenkt.')
  expect(
    sentence({ ...entry, action: 'letter', target: null, detail: 'Fest' }),
  ).toBe('Marc hat die E-Mail „Fest“ verschickt.')
  expect(
    sentence({
      ...entry,
      action: 'mail-server',
      target: null,
      detail: 'smtp.example.org:587',
    }),
  ).toBe('Marc hat den Mailserver smtp.example.org:587 eingestellt.')
})

test('it names nobody whose account is gone', () => {
  expect(sentence({ ...entry, action: 'sign-out', target: null })).toBe(
    'Marc hat ein gelöschtes Konto überall abgemeldet.',
  )
})

test('it tells details, also of entries from before that have none', () => {
  const say = (action: string, detail: string | null) =>
    sentence({ ...entry, action, detail })
  expect(say('time', null)).toBe(
    'Marc hat Zeit oder Jahreszeit im Dorf eingestellt.',
  )
  expect(say('time', '- - 1440')).toBe(
    'Marc hat Zeit oder Jahreszeit im Dorf eingestellt: Jahreszeit nach dem Datum, echte Uhrzeit.',
  )
  expect(say('time', `winter ${Date.UTC(2026, 11, 24, 18)} 60`)).toBe(
    'Marc hat Zeit oder Jahreszeit im Dorf eingestellt: Jahreszeit Winter, 24.12.2026, 18:00 Uhr, ein Tag dauert 1 Stunde.',
  )
  expect(say('weather', 'schnee 90')).toBe(
    'Marc hat das Wetter im Dorf für 1 Stunde und 30 Minuten auf „Schnee“ gestellt.',
  )
  expect(say('note', 'Hellweg')).toBe('Marc hat eine Notiz angelegt (Hellweg).')
  expect(say('visit', null)).toBe('Marc ist ins Dorf gekommen.')
  expect(say('visit', '25')).toBe(
    'Marc ist ins Dorf gekommen und 25 Minuten geblieben.',
  )
})

test('it does not blame an account for what a stranger did', () => {
  expect(sentence({ ...entry, actor: null, action: 'locked' })).toBe(
    'Für Anna wurde zu oft ein falsches Passwort eingegeben.',
  )
  expect(sentence({ ...entry, actor: null, action: 'note-deleted' })).toBe(
    'Jemand hat eine Notiz gelöscht.',
  )
})
