import { addApp } from '../phone/apps'
import { onPhone } from '../phone/case'
import type { Vehicle } from '../vehicles/parked'
import type { Spot } from '../vehicles/roads'
import type { Calls } from './calls'
import { portrait } from './picture'

interface Guide {
  /** How many metres it is to a place. */
  far(at: Spot): number
  /** The nearest bus stop and the next bus there. */
  bus(): { stop: Spot & { name: string }; seconds: number | null } | null
  /** Leads the player to a place. */
  lead(name: string, at: Spot): void
}

interface Row {
  id: string
  picture: Pick<Vehicle, 'kind' | 'colour'>
  title: string
  text: string
  /** It is on its way or stands ready. */
  now?: boolean
  button?: { icon: string; label: string; name: string; run(): void }
}

const metres = (far: number) => `${Math.max(1, Math.round(far / 10)) * 10} m`

/** The portrait is needed again for the next row. */
const copy = (from: HTMLCanvasElement) => {
  const to = document.createElement('canvas')
  to.width = from.width
  to.height = from.height
  to.getContext('2d')!.drawImage(from, 0, 0)
  to.setAttribute('aria-hidden', 'true')
  return to
}

/** The app that calls vehicles. Returns a function that takes it away. */
export function createCallPanel(calls: Calls, guide: Guide): () => void {
  const panel = document.createElement('div'),
    list = document.createElement('ul'),
    shown = new Map<string, { row: HTMLElement; is: string }>()
  let leave = () => {},
    timer = 0
  panel.className = 'calls phone-page'
  list.className = 'calls-list'
  panel.append(list)

  const lead = (name: string, at: Spot) => {
    guide.lead(name, at)
    leave()
  }
  const rows = (): Row[] => {
    const { current } = calls,
      all: Row[] = []
    for (const { order, free, near, sample, brings } of calls.offers()) {
      const mine = current?.order === order
      if (mine) {
        const { vehicle, phase, name, seconds, open } = current,
          there = phase === 'there' && !!vehicle
        all.unshift({
          id: 'now',
          now: true,
          picture: vehicle ?? sample ?? { kind: order.kinds[0], colour: 0 },
          title: there
            ? `Dein ${name} steht bereit.`
            : `Dein ${name} ist unterwegs.`,
          text: there
            ? `${metres(guide.far(vehicle))} von dir`
            : phase === 'unloads'
              ? 'Er lädt dein Auto ab.'
              : seconds > 1
                ? `Noch ${seconds} Sekunden`
                : 'Gleich da',
          button: there
            ? {
                icon: 'pin',
                label: 'Hin',
                name: `Zu deinem ${name}`,
                run: () => lead(`Dein ${name}`, vehicle),
              }
            : open
              ? {
                  icon: 'cross',
                  label: 'Stopp',
                  name: `${name} abbestellen`,
                  run: () => {
                    calls.cancel()
                    fill()
                  },
                }
              : undefined,
        })
        // What has come can be called once more.
        if (!there) continue
      }
      all.push({
        id: order.id,
        picture: sample ?? { kind: order.kinds[0], colour: 0 },
        title: order.name,
        text: free
          ? brings
            ? 'holt dein Auto'
            : (order.about ?? `in ${order.wait} s da`)
          : near
            ? `steht ${metres(guide.far(near))} von dir`
            : 'gerade keiner frei',
        button: free
          ? {
              icon: 'phone',
              label: 'Rufen',
              name: `${order.name} rufen`,
              run: () => {
                calls.order(order.id)
                fill()
                panel.scrollTop = 0
              },
            }
          : near && !mine
            ? {
                icon: 'pin',
                label: 'Hin',
                name: `Zum ${order.name}`,
                run: () => lead(order.name, near),
              }
            : undefined,
      })
    }
    const bus = guide.bus()
    if (bus) {
      const { stop, seconds } = bus,
        minutes = Math.round((seconds ?? 0) / 60)
      all.push({
        id: 'bus',
        picture: { kind: 'bus', colour: 0 },
        title: 'Bus',
        text:
          seconds === null
            ? 'gerade keiner unterwegs'
            : minutes
              ? `nächster in ${minutes} min`
              : 'nächster kommt gleich',
        button: {
          icon: 'pin',
          label: 'Hin',
          name: `Zur Haltestelle ${stop.name}`,
          run: () => lead(`Haltestelle ${stop.name}`, stop),
        },
      })
    }
    return all
  }

  const build = ({ picture, title, text, now, button }: Row) => {
    const row = document.createElement('li'),
      frame = document.createElement('span'),
      words = document.createElement('div'),
      head = document.createElement('b'),
      more = document.createElement('span')
    row.classList.toggle('calls-now', !!now)
    frame.className = 'calls-picture'
    frame.append(copy(portrait(picture)))
    head.textContent = title
    more.textContent = text
    words.append(head, more)
    row.append(frame, words)
    if (button) {
      const b = document.createElement('button')
      b.type = 'button'
      b.dataset.icon = button.icon
      b.textContent = button.label
      b.setAttribute('aria-label', button.name)
      row.append(b)
    }
    return row
  }

  /** Changes only what is different, so that no button goes away under a finger. */
  const fill = () => {
    const all = rows()
    for (const [id, { row }] of shown)
      if (!all.some((one) => one.id === id)) {
        row.remove()
        shown.delete(id)
      }
    all.forEach((one, n) => {
      const { picture, title, now, button } = one,
        is = JSON.stringify([
          picture.kind,
          picture.colour,
          title,
          now,
          button?.name,
        ])
      let old = shown.get(one.id)
      if (old?.is !== is) {
        const next = { row: build(one), is }
        old?.row.replaceWith(next.row)
        shown.set(one.id, (old = next))
      }
      const { row } = old,
        text = row.querySelector('div > span')!,
        b = row.querySelector('button')
      if (text.textContent !== one.text) text.textContent = one.text
      if (b) b.onclick = button!.run
      if (list.children[n] !== row) list.insertBefore(row, list.children[n])
    })
  }

  const removeApp = addApp({
    id: 'calls',
    order: 3.7,
    label: () => 'Rufen',
    icon: () =>
      'M3 1h6v1h1v2h1v5h-1v2H8V9H4v2H2V9H1V4h1V2h1zM4 3v1h4V3zM3 6v1h1V6zM8 6v1h1V6z',
    colour: '#c8402c',
    run: () => {
      fill()
      leave = onPhone('Rufen', panel, () => clearInterval(timer))
      timer = window.setInterval(fill, 500)
    },
  })
  return () => {
    leave()
    removeApp()
  }
}
