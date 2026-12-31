import { api, AREAS, type Entry } from './api'
import { attempt, button, fill, h, moment } from './dom'
import type { Page } from './main'
import { sentence } from './sentence'

const PAGE = 50

export const showLog: Page = (place) => {
  const search = h('input', {
      type: 'search',
      placeholder: 'Spitzname suchen',
      'aria-label': 'Suchen',
      autocomplete: 'off',
      spellcheck: false,
    }),
    area = h('select', { 'aria-label': 'Bereich' }),
    list = h('ol', { className: 'log' }),
    box = h('div', {})
  area.add(new Option('Alles', ''))
  for (const [value, text] of Object.entries(AREAS))
    area.add(new Option(text, value))
  let last: number | undefined,
    request = 0
  const ask = (id?: number) =>
    api.log({ area: area.value, search: search.value }, id)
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
    () =>
      attempt(more, async () => {
        const mine = request,
          entries = await ask(last)
        // Meanwhile something else was searched.
        if (mine === request) add(entries)
      }),
    'plain',
  )
  const load = () => {
    const mine = ++request,
      // Only the newest search may fill the page.
      now = h('div', {})
    void fill(now, ask, (entries) => {
      if (mine !== request) return []
      list.replaceChildren()
      add(entries)
      return entries.length
        ? [list, more]
        : [
            h(
              'p',
              { className: 'empty' },
              search.value || area.value
                ? 'Nichts passt dazu.'
                : 'Noch nichts.',
            ),
          ]
    }).then(() => {
      if (mine === request) box.replaceChildren(now)
    })
  }
  place.append(
    h(
      'p',
      { className: 'total' },
      'Was Admins und Moderatoren ändern, steht hier 180 Tage. Anmeldungen, Konten und Besuche der Spieler stehen hier 30 Tage.',
    ),
    h('div', { className: 'filters log-filters' }, search, area),
    box,
  )
  let typing: ReturnType<typeof setTimeout>
  search.oninput = () => {
    clearTimeout(typing)
    typing = setTimeout(load, 300)
  }
  area.onchange = load
  load()
  return () => {
    clearTimeout(typing)
    request++
  }
}
