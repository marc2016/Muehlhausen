import { api, type Entry } from './api'
import { attempt, button, fill, h, moment } from './dom'
import type { Page } from './main'
import { sentence } from './sentence'

const PAGE = 50

export const showLog: Page = (place) => {
  const list = h('ol', { className: 'log' }),
    box = h('div', {})
  let last: number | undefined
  const add = (entries: Entry[]) => {
    list.append(
      ...entries.map((entry) =>
        h(
          'li',
          {},
          h('time', { dateTime: entry.at }, moment(entry.at)),
          h('span', {}, sentence(entry)),
        ),
      ),
    )
    last = entries.at(-1)?.id ?? last
    more.hidden = entries.length < PAGE
  }
  const more = button(
    'down',
    'Ältere zeigen',
    () => attempt(more, async () => add(await api.log(last))),
    'plain',
  )
  place.append(
    h(
      'p',
      { className: 'total' },
      'Was Admins und Moderatoren in den letzten 180 Tagen geändert haben.',
    ),
    box,
  )
  void fill(
    box,
    () => api.log(),
    (entries) => {
      list.replaceChildren()
      add(entries)
      return entries.length
        ? [list, more]
        : [h('p', { className: 'empty' }, 'Noch nichts.')]
    },
  )
}
