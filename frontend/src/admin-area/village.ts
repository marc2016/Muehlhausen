import { timePart } from '../admin/time'
import { VillageClock } from '../map/calendar'
import { api } from './api'
import { fill, h } from './dom'
import type { Page } from './main'

/** The same form as in the game. */
export const showVillage: Page = (place) => {
  const box = h('div', { className: 'village' })
  place.append(box)
  void fill(box, api.time, (news) => {
    const clock = new VillageClock()
    clock.hear(news)
    const part = timePart(clock, () => {})()
    part.classList.add('card')
    return [part]
  })
}
