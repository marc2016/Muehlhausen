import { expect, test } from 'vitest'

import { findings, report, type State } from './findings'
import { Meter, type Part } from './meter'

/** Runs frames; each is its length and the milliseconds of some parts. */
function run(
  ...frames: [length: number, parts: Partial<Record<Part, number>>][]
) {
  let now = 0
  const meter = new Meter(() => now)
  meter.start()
  for (const [length, parts] of frames) {
    const begin = now
    meter.begin(() => 'Heerener Straße')
    for (const [part, time] of Object.entries(parts)) {
      now += time
      meter.mark(part as Part)
    }
    now = begin + length
  }
  meter.begin(() => 'Heerener Straße')
  return { meter, wait: (time: number) => (now += time) }
}

const times = <T>(count: number, value: T) => Array<T>(count).fill(value)

const state = (meter: Meter, other: Partial<State> = {}): State => ({
  ...meter.figures(),
  place: 'Heerener Straße, x 1 m, y 2 m',
  things: 10,
  textures: 5,
  memory: 0,
  kept: 90 * 1024 * 1024,
  webgl: true,
  screen: '800 x 600',
  zoom: '1 von 4',
  server: true,
  players: 1,
  answer: 20,
  errors: { count: 0, last: '' },
  version: '1',
  ...other,
})
const texts = (...args: Parameters<typeof state>) =>
  findings(state(...args)).map(({ text }) => text)

const smooth = () =>
  run(...times<[number, object]>(100, [16, { Boden: 2, Ausgabe: 1 }])).meter

test('counts frames and the time of their parts', () => {
  const { fps, work, parts, stutters, spots } = smooth().figures()
  expect(fps).toBeCloseTo(62.5)
  expect(work).toBeCloseTo(3)
  expect(parts.Boden).toBeCloseTo(2)
  expect([stutters, spots]).toEqual([0, []])
})

test('looks at the last seconds only, but remembers where it stuttered', () => {
  const { meter } = run(
    [120, { Boden: 90 }],
    ...times<[number, object]>(400, [16, {}]),
  )
  const { longest, stutters, spots } = meter.figures()
  expect([longest, stutters]).toEqual([16, 0])
  expect(spots).toEqual([
    { street: 'Heerener Straße', count: 1, longest: 120, part: 'Boden' },
  ])
})

test('leaves out the time in the background', () => {
  const { meter, wait } = run([16, {}])
  wait(60_000)
  meter.skip()
  meter.begin(() => '')
  wait(16)
  meter.begin(() => '')
  expect(meter.figures().longest).toBe(16)
})

test('measures nothing while it is off', () => {
  const meter = new Meter()
  meter.begin(() => '')
  meter.mark('Boden')
  meter.begin(() => '')
  expect(meter.figures().fps).toBeNull()
})

test('finds nothing where all is well', () => {
  expect(texts(smooth())).toEqual([])
  expect(report(state(smooth()), 'Test')).toContain('Keine Probleme erkannt.')
})

test('names the slow part', () => {
  const { meter } = run(...times<[number, object]>(50, [40, { Boden: 30 }]))
  expect(texts(meter)).toEqual([
    'Es ruckelt: nur 25 Bilder pro Sekunde. Am längsten dauert "Boden".',
  ])
})

test('does not blame the game for a slow graphics chip or a limited device', () => {
  const slow = run(...times<[number, object]>(50, [40, { Boden: 3 }])).meter
  expect(texts(slow)[0]).toContain('eher am Browser oder Grafikchip')
  const limited = run(
    ...times<[number, object]>(50, [33.3, { Boden: 3 }]),
  ).meter
  expect(texts(limited)[0]).toContain('Stromsparmodus')
})

test('names a single stutter and its cause', () => {
  const { meter } = run(...times<[number, object]>(100, [16, {}]), [
    80,
    { 'Häuser und Dinge': 70 },
  ])
  expect(texts(meter)).toEqual([
    'Gerade einmal gestockt, bis zu 80 ms. Ursache: "Häuser und Dinge".',
  ])
})

test('remembers a place where it stuttered often', () => {
  const jolts = (count: number) =>
    run(
      ...times<[number, object]>(count, [135, { Boden: 120 }]),
      ...times<[number, object]>(400, [16, {}]),
    ).meter
  expect(texts(jolts(29))).toEqual([
    'Seit dem Öffnen 29-mal gestockt, am längsten 135 ms (Heerener Straße). Ursache: "Boden".',
  ])
  expect(texts(jolts(1))).toEqual([])
})

test('names trouble with the server only if there should be one', () => {
  const off = { players: null, answer: null }
  expect(texts(smooth(), off)).toEqual([
    'Keine Verbindung zu den Mitspielern.',
    'Der Server antwortet nicht.',
  ])
  expect(texts(smooth(), { ...off, server: false })).toEqual([])
  expect(texts(smooth(), { answer: 400 })).toEqual([
    'Der Server antwortet langsam: 400 ms.',
  ])
})

test('puts errors of the program first', () => {
  const found = texts(smooth(), {
    webgl: false,
    memory: 1e9,
    kept: 90 * 1024 * 1024,
    errors: { count: 2, last: 'Error: Oh' },
  })
  expect(found[0]).toBe('Fehler im Programm (2): Error: Oh')
  expect(found).toHaveLength(3)
})
