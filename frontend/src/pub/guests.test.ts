import { describe, expect, it } from 'vitest'

import { Pub } from '../map/pub'
import { guestsAt } from './guests'
import { fullness } from './hours'

const { seats } = new Pub(0)

describe('guestsAt', () => {
  it('is empty in the early morning and full on a Saturday evening', () => {
    expect(guestsAt(seats, new Date('2027-01-13T05:00Z'))).toEqual([])
    expect(guestsAt(seats, new Date('2027-01-16T20:00Z'))).toHaveLength(
      seats.length,
    )
  })

  it('has fewer guests on a weekday', () => {
    expect(fullness(new Date('2027-01-13T20:00Z'))).toBeLessThan(
      fullness(new Date('2027-01-16T20:00Z')),
    )
  })

  it('shows everybody the same grown-ups, each only once', () => {
    const now = new Date('2027-01-16T20:00Z'),
      guests = guestsAt(seats, now)
    expect(guestsAt(seats, now)).toEqual(guests)
    expect(guests.some(({ look }) => look.child)).toBe(false)
    expect(new Set(guests.map(({ look }) => look)).size).toBe(guests.length)
  })
})
