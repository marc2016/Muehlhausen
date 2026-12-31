import { expect, test, vi } from 'vitest'

import type { Walker } from '../map/player'
import type { Fleet } from '../vehicles/fleet'
import type { Vehicle } from '../vehicles/parked'
import type { Village } from './places'
import { ParcelRound, route } from './parcels'

vi.mock('../map/post', () => ({
  parcel: () => ({ w: 10, h: 9 }),
  letter: () => ({ w: 7, h: 5 }),
}))
vi.mock('../play/things', () => ({ mark: () => ({ w: 1, h: 1 }) }))

const stop = (x: number) => ({
  far: x,
  from: { x, y: 0 },
  to: { x, y: 60 },
})

function start() {
  const van = { kind: 'parcelVan', x: 0, y: 0 } as Vehicle,
    man = { x: 0, y: 0, side: 0, step: 0 } as Walker,
    fleet = {
      driven: van as Vehicle | null,
      free: true,
      waits: () => fleet.free,
    },
    say = vi.fn(),
    stops = route([stop(400), stop(420), stop(900)], van),
    village = {
      man,
      doors: [{ x: 400, y: 60, street: 'Dorfstraße' }],
      say,
      sound: vi.fn(),
    } as unknown as Village,
    job = new ParcelRound(village, fleet as unknown as Fleet, van, stops)
  return { van, man, fleet, say, stops, job }
}

test('the player brings parcels to one door after the other', () => {
  const { van, man, fleet, stops, job } = start()
  // Not the neighbour of the first house, and so none twice
  expect(stops.map(({ far }) => far)).toEqual([400, 900, 420])
  expect(job.text).toBe('Paket 1 von 3: Dorfstraße')
  Object.assign(man, { x: 400, y: 60 })
  // Not out of the window
  job.state()
  expect(job.at.x).toBe(400)
  van.x = 390
  fleet.driven = null
  expect(job.items()).toHaveLength(2)
  expect(job.state()).toBe('open')
  expect(job.at.x).toBe(900)
  van.x = man.x = 900
  job.state()
  van.x = man.x = 420
  expect(job.state()).toBe('done')
})

test('nothing is there without the van', () => {
  const { man, fleet, say, job } = start()
  fleet.driven = null
  Object.assign(man, { x: 400, y: 60 })
  job.state()
  job.state()
  expect(say).toHaveBeenCalledTimes(1)
  expect(job.at.x).toBe(400)
})

test('the round is over when the driver has the van again', () => {
  const { fleet, job } = start()
  fleet.driven = null
  fleet.free = false
  expect(job.state()).toBe('gone')
})
