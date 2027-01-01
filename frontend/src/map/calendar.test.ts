import { afterEach, expect, test, vi } from 'vitest'

import { easter, momentOf, VillageClock, wallClock } from './calendar'
import { sunHeight } from './sun'

const at = (time: string) => momentOf(new Date(`${time}Z`))

test.each([
  ['2026-12-27T12:00', 'winter'],
  ['2027-02-28T12:00', 'kahl'],
  ['2027-03-01T00:00', 'fruehling'],
  ['2027-06-01T00:00', 'sommer'],
  ['2027-09-01T00:00', 'herbst'],
  ['2027-12-01T00:00', 'winter'],
])('on %s it is %s', (time, season) => {
  expect(at(time).season).toBe(season)
})

test('goes by the clocks in Germany, in winter and in summer', () => {
  expect(wallClock(new Date('2026-12-31T23:00:00Z')).toISOString()).toBe(
    '2027-01-01T00:00:00.000Z',
  )
  expect(wallClock(new Date('2027-05-31T22:00:00Z')).toISOString()).toBe(
    '2027-06-01T00:00:00.000Z',
  )
})

test('has Christmas lights from the first of December to Epiphany', () => {
  expect(at('2026-11-30T23:59').advent).toBe(false)
  expect(at('2026-12-01T00:00').advent).toBe(true)
  expect(at('2027-01-06T23:59').advent).toBe(true)
  expect(at('2027-01-07T00:00').advent).toBe(false)
  expect(at('2026-12-24T18:00').greeting).toBe('Frohe Weihnachten!')
})

test('has most fireworks just after midnight on New Year', () => {
  const eve = at('2026-12-31T23:59'),
    midnight = at('2027-01-01T00:00')
  expect(eve.night).toBe(1)
  expect(midnight.night).toBe(1)
  expect(midnight.lit).toBeGreaterThan(at('2027-01-01T01:00').lit)
  expect(midnight.greeting).toBe('Frohes neues Jahr 2027!')
  expect(at('2026-12-31T12:00').night).toBe(0)
  expect(midnight.rockets).toBeGreaterThan(eve.rockets)
  expect(at('2026-12-30T23:59')).toMatchObject({ alone: 0, rockets: 0 })
  expect(at('2027-01-02T00:00').rockets).toBe(0)
})

test("has only somebody with a rocket now and then until late on New Year's Eve", () => {
  const rate = (time: string) => at(`2026-12-31T${time}`).alone
  for (const time of ['08:00', '12:00', '18:00', '20:59']) {
    expect(rate(time)).toBeGreaterThan(0)
    expect(rate(time)).toBeLessThanOrEqual(1 / 60)
  }
  expect(rate('03:00')).toBe(0)
  expect(rate('21:00')).toBeGreaterThan(rate('20:59'))
  expect(rate('22:00')).toBeGreaterThan(rate('21:59'))
  expect(rate('23:00')).toBeGreaterThan(rate('22:59'))
})

test('has groups that gather before midnight and light all rockets after it', () => {
  expect(at('2026-12-31T23:29').groups).toBe(0)
  expect(at('2026-12-31T23:30')).toMatchObject({ groups: 1, alone: 0 })
  for (const time of ['00:00', '01:59', '03:00', '15:00', '23:59']) {
    const { alone, groups, lit } = at(`2027-01-01T${time}`)
    expect(alone).toBe(0)
    expect(groups).toBeGreaterThan(0)
    expect(lit).toBeGreaterThan(0)
  }
  expect(at('2027-01-01T03:00').groups).toBeLessThan(1)
  expect(at('2027-01-02T00:00')).toMatchObject({ groups: 0, lit: 0 })
})

test("celebrates from the afternoon of New Year's Eve until two", () => {
  expect(at('2026-12-31T16:59').party).toBe(false)
  expect(at('2026-12-31T17:00').party).toBe(true)
  expect(at('2027-01-01T01:59').party).toBe(true)
  expect(at('2027-01-01T02:00').party).toBe(false)
  expect(at('2026-12-30T18:00').party).toBe(false)
})

test('starts at another time if the address asks for it', () => {
  const time = (search: string) => new VillageClock(search).now().toISOString()
  expect(time('?datum=2026-12-31T23:59')).toMatch(/^2026-12-31T23:59/)
  expect(time('?datum=2026-04-05')).toMatch(/^2026-04-05T12:00/)
  expect(time('?datum=bald').slice(0, 13)).toBe(
    wallClock(new Date()).toISOString().slice(0, 13),
  )
})

// Sunrise and sunset in Unna, as almanacs give them.
test.each([
  ['2026-12-31', '08:35', '16:27'],
  ['2027-03-20', '06:31', '18:41'],
  ['2027-06-21', '05:11', '21:50'],
  ['2027-10-30', '08:14', '18:08'],
])('on %s the sun rises at %s and sets at %s', (day, rise, set) => {
  const height = (time: string, minutes: number) =>
    sunHeight(new Date(Date.parse(`${day}T${time}Z`) + minutes * 6e4))
  expect(height(rise, -12)).toBeLessThan(-0.8)
  expect(height(rise, 12)).toBeGreaterThan(-0.8)
  expect(height(set, -12)).toBeGreaterThan(-0.8)
  expect(height(set, 12)).toBeLessThan(-0.8)
})

test('is dark at night, bright by day and between them at dusk', () => {
  expect(at('2027-12-10T18:00').night).toBe(1)
  expect(at('2027-06-10T20:00')).toMatchObject({
    night: 0,
    light: [255, 255, 255],
    time: '20:00',
  })
  const dusk = at('2027-12-10T16:40')
  expect(dusk.night).toBeGreaterThan(0)
  expect(dusk.night).toBeLessThan(1)
})

afterEach(() => void vi.useRealTimers())

test('lets days be shorter and goes by the clock of the server', () => {
  vi.useFakeTimers({ now: new Date('2027-01-10T10:00Z') })
  const clock = new VillageClock(),
    now = Date.now() + 36e5
  // This device is an hour late.
  clock.hear({
    now,
    clock: { season: null, start: null, since: null, dayMinutes: 1440 },
  })
  expect(clock.moment().time).toBe('12:00')

  clock.hear({
    now,
    clock: {
      season: 'sommer',
      start: Date.parse('2027-01-10T22:00Z'),
      since: now - 60_000,
      dayMinutes: 60,
    },
  })
  expect(clock.moment()).toMatchObject({ time: '22:24', season: 'sommer' })
  vi.advanceTimersByTime(10 * 60_000)
  expect(clock.now().toISOString()).toBe('2027-01-11T02:24:00.000Z')
})

test('sets the time in this game only', () => {
  vi.useFakeTimers({ now: new Date('2027-01-10T10:00Z') })
  const clock = new VillageClock('?datum=2027-07-01')
  clock.hear({
    now: 0,
    clock: { season: null, start: null, since: null, dayMinutes: 1440 },
  })
  expect(clock.moment().season).toBe('sommer')
  clock.set('herbst', null, 1440)
  expect(clock.moment()).toMatchObject({ season: 'herbst', time: '11:00' })
})

test('the weather that was chosen comes from the server and ends', () => {
  vi.useFakeTimers({ now: new Date('2027-07-10T10:00Z') })
  const clock = new VillageClock(),
    news = {
      now: Date.now(),
      clock: { season: null, start: null, since: null, dayMinutes: 1440 },
    }
  clock.hear({
    ...news,
    weather: { kind: 'regen', since: 0, until: Date.now() + 5000 },
  })
  expect(clock.chosen?.kind).toBe('regen')
  vi.advanceTimersByTime(5000)
  expect(clock.chosen).toBeNull()
  clock.choose('gewitter', null)
  expect(clock.chosen).toEqual({
    kind: 'gewitter',
    since: clock.real(),
    until: null,
  })
  clock.hear(news)
  expect(clock.chosen).toBeNull()

  const trial = new VillageClock('?wetter=schnee')
  trial.hear({ ...news, weather: { kind: 'regen', since: 0, until: null } })
  expect(trial.chosen?.kind).toBe('schnee')
})

test('showers last as long as ever when days are short', () => {
  vi.useFakeTimers({ now: new Date('2027-07-10T10:00Z') })
  const clock = new VillageClock()
  clock.set(null, Date.parse('2027-07-10T12:00Z'), 60)
  vi.advanceTimersByTime(60_000)
  expect(clock.now().toISOString()).toBe('2027-07-10T12:24:00.000Z')
  expect(clock.steady().toISOString()).toBe('2027-07-10T12:01:00.000Z')
})

test.each([
  '2024-03-31',
  '2025-04-20',
  '2026-04-05',
  '2027-03-28',
  '2038-04-25',
])('knows that Easter is on %s', (day) => {
  expect(easter(+day.slice(0, 4)).toISOString().slice(0, 10)).toBe(day)
  expect(at(`${day}T12:00`).greeting).toBe('Frohe Ostern!')
})

test('sends Father Christmas out on Christmas Eve only', () => {
  expect(at('2026-12-23T23:59').santa).toBe(false)
  expect(at('2026-12-24T00:00').santa).toBe(true)
  expect(at('2026-12-24T23:59').santa).toBe(true)
  expect(at('2026-12-25T00:00').santa).toBe(false)
  expect(at('2026-12-31T12:00').santa).toBe(false)
})

test('tells for any moment whether snow lies', () => {
  const clock = new VillageClock('?datum=2027-01-06T12:00'),
    noon = clock.real(),
    days = [0, 1, 2, 3, 4, 5].map((day) => clock.snowOf(noon + day * 864e5))
  expect(days).toEqual([
    'liegt',
    'taut',
    'keiner',
    'keiner',
    'keiner',
    'keiner',
  ])
  expect(clock.moment()).toMatchObject({ season: 'winter', thaw: false })
  expect(new VillageClock('?datum=2027-07-06').snowOf(Date.now())).toBe(null)
  expect(new VillageClock('?datum=2027-01-07').moment()).toMatchObject({
    season: 'kahl',
    thaw: true,
  })
})

test('an admin decides whether snow lies', () => {
  const clock = new VillageClock('?datum=2027-01-06T12:00'),
    start = Date.parse('2027-01-09T12:00Z')
  clock.set(null, start, 1440)
  expect(clock.moment().season).toBe('kahl')
  clock.set(null, start, 1440, 'liegt')
  expect(clock.moment().season).toBe('winter')
  clock.set(null, start, 1440, 'taut')
  expect(clock.moment()).toMatchObject({ season: 'kahl', thaw: true })
  // Snow that an admin lets fall stays on the ground.
  clock.choose('schnee', null)
  expect(clock.moment().season).toBe('winter')
  clock.choose(null, null)
  // In summer there is none, whatever was set for the winter.
  clock.set('sommer', null, 1440, 'liegt')
  expect(clock.moment().season).toBe('sommer')
  expect(clock.snowOf(clock.real())).toBe(null)
})

test('the address says whether snow lies, until an admin does', () => {
  const clock = new VillageClock('?datum=2027-01-09T12:00&schnee=liegt')
  expect(clock.moment().season).toBe('winter')
  clock.set(null, null, 1440, 'keiner')
  expect(clock.snowOf(Date.parse('2027-01-20T12:00Z'))).toBe('keiner')
})

test('in winter without snow it rains instead', () => {
  const clock = new VillageClock('?datum=2027-01-09T05:00&schnee=keiner'),
    from = clock.real(),
    hours = Array.from({ length: 48 * 12 }, (_, i) =>
      clock.weatherOf(from + i * 300_000),
    )
  expect(hours.every(({ snow, storm }) => !snow && !storm)).toBe(true)
  expect(hours.some(({ rain }) => rain > 0)).toBe(true)
  expect(hours.some(({ rain }) => !rain)).toBe(true)
})
