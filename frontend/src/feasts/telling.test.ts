import { expect, test, vi } from 'vitest'

import { feastAt } from './feasts'
import { announce, feastTasks, visit } from './telling'

const on = (time: string) => feastAt(new Date(`${time}Z`))

test('tells once that there is a feast today, until the player was there', () => {
  const tell = vi.fn(),
    lead = vi.fn(),
    before = on('2027-01-08T12:00')!,
    today = on('2027-01-09T12:00')!
  announce(before, lead, tell)
  expect(feastTasks(before)).toEqual([])
  expect(tell).not.toHaveBeenCalled()

  announce(today, lead, tell)
  announce(on('2027-01-09T17:00'), lead, tell)
  expect(tell).toHaveBeenCalledOnce()
  const [{ title, text, acts }] = tell.mock.calls[0]
  expect([title, text]).toEqual([
    'Knutfest',
    'Heute ab 16 Uhr an der Feuerwehr.',
  ])
  acts[0].run()
  expect(lead).toHaveBeenCalledWith(today)

  expect(feastTasks(today)).toMatchObject([{ title: 'Knutfest besuchen' }])
  visit(today)
  expect(feastTasks(today)).toEqual([])
  // Whoever is at the next one already need not be told.
  const easter = on('2027-03-27T18:00')!
  visit(easter)
  announce(easter, lead, tell)
  expect(tell).toHaveBeenCalledOnce()
})
