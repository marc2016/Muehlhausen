import { expect, test } from 'vitest'

import type { YearSeason } from './art'
import { momentOf } from './calendar'
import { type Air, choices, FAIR, greeting, type Speaker } from './greetings'

const at = (time: string, more: Partial<Air> = {}): Air => {
  const clock = new Date(`${time}Z`)
  return { ...FAIR, clock, season: momentOf(clock).season, ...more }
}
/** All that can be said. */
const words = (air: Air, speaker?: Speaker) =>
  choices(air, speaker).flatMap(([, list]) => list)
const SPEAKERS: Speaker[] = [
  {},
  { child: true },
  { inside: true },
  { child: true, inside: true },
]

test('nobody says good morning in the evening, or good evening in the morning', () => {
  for (const who of SPEAKERS)
    for (let month = 1; month <= 12; month++)
      for (let hour = 0; hour < 24; hour++) {
        const time = `2026-${`${month}`.padStart(2, '0')}-10T${`${hour}`.padStart(2, '0')}:00`,
          said = words(at(time), who).join()
        expect(said).not.toBe('')
        if (hour < 4 || hour >= 11) expect(said).not.toMatch(/Morgen!/)
        if (hour >= 4 && hour < 18) expect(said).not.toMatch(/Abend!/)
      }
})

test('people greet by the time of day', () => {
  expect(words(at('2026-07-08T08:00'))).toContain('Guten Morgen!')
  expect(words(at('2026-07-08T12:00'))).toContain('Mahlzeit!')
  expect(words(at('2026-07-08T15:00'))).toContain('Guten Tag!')
  expect(words(at('2026-07-08T19:00'))).toContain('Guten Abend!')
  expect(words(at('2026-07-08T23:00'))).toContain('So spät noch unterwegs?')
})

test('people wish a good weekend only when it comes', () => {
  expect(words(at('2026-07-08T15:00'))).not.toContain('Schönes Wochenende!')
  expect(words(at('2026-07-10T15:00'))).toContain('Schönes Wochenende!')
  expect(words(at('2026-07-12T15:00'))).toContain('Schönen Sonntag!')
  expect(words(at('2026-07-12T17:00'))).not.toContain('Schönen Feierabend!')
})

test('people talk about the season the village shows', () => {
  const only: Record<YearSeason, string> = {
    fruehling: 'Allet blüht schon!',
    sommer: 'Schöner Sommertag, ne?',
    herbst: 'Überall dat Laub!',
    winter: 'Kalt heute, ne?',
  }
  for (const season of Object.keys(only) as YearSeason[]) {
    // Also when an admin chose it in July.
    const said = words(at('2026-07-08T15:00', { season }))
    for (const [other, line] of Object.entries(only))
      expect(said.includes(line)).toBe(other === season)
  }
})

test('people talk about the winter without snow, too', () => {
  const said = words(at('2027-01-12T17:30', { season: 'kahl' }))
  expect(said).toContain('Schon wieder dunkel!')
  expect(said).not.toContain('Kuck ma, et schneit!')
})

test('the words fit the light and the weather', () => {
  const dark = 'Schon wieder dunkel!'
  expect(words(at('2026-12-10T18:00'))).toContain(dark)
  expect(words(at('2026-12-10T13:00'))).not.toContain(dark)
  expect(words(at('2026-06-20T20:00'))).toContain('Noch so schön hell!')
  expect(words(at('2026-09-20T21:00')).join()).not.toMatch(/hell/)
  const grey = at('2026-07-08T15:00', { rain: 0.7, grey: 1 })
  expect(words(grey)).not.toContain('Schöner Sommertag, ne?')
  expect(words(grey)).toContain('So ein Sauwetter!')
  expect(words(at('2026-12-10T12:00', { snow: 0.6 }))).toContain(
    'Kuck ma, et schneit!',
  )
  const storm = at('2026-07-08T15:00', { rain: 1, storm: 1 })
  expect(greeting(storm, () => 0)).toBe('Schnell nach Hause!')
})

test.each([
  ['2027-01-01', 'Frohes Neues!'],
  ['2027-02-08', 'Helau!'],
  ['2027-03-28', 'Frohe Ostern!'],
  ['2027-05-16', 'Schöne Pfingsten!'],
  ['2026-12-05', 'Schöne Adventszeit!'],
  ['2026-12-25', 'Frohe Weihnachten!'],
  ['2026-12-31', 'Guten Rutsch!'],
])('on %s people say "%s"', (day, line) => {
  expect(words(at(`${day}T12:00`))).toContain(line)
  expect(words(at('2026-07-08T12:00'))).not.toContain(line)
})
