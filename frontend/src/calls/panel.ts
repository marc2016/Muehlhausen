import { addApp } from '../phone/apps'
import { onPhone } from '../phone/case'
import { M } from '../map/map'
import type { Vehicle } from '../vehicles/parked'
import type { Spot } from '../vehicles/roads'
import type { Calls } from './calls'
import { type GoodName, nameOf, PAY } from '../play/goods'
import { portrait } from './picture'

import { FARE, type Rides } from '../rides/rides'
import type { HelpCall } from './help'
import type { PizzaCall } from './pizza'
import type { SweeperCall } from './sweeper'

interface Guide {
  /** How many metres it is to a place. */
  far(at: Spot): number
  /** The nearest bus stop and the next bus there. */
  bus(): {
    stop: Spot & { name: string }
    seconds: number | null
    name: string | null
  } | null
  /** Leads the player to a place. */
  lead(name: string, at: Spot): void
  /** Shows the pizzas, and tells which one the player wants. */
  choose(order: (pizza: GoodName) => void): void
  say(text: string): void
}

interface Row {
  id: string
  picture: Pick<Vehicle, 'kind' | 'colour'>
  title: string
  text: string
  /** It is on its way or stands ready. */
  now?: boolean
  button?: Button
  /** A second one below it. */
  below?: Button
}

interface Button {
  icon: string
  label: string
  name: string
  /** It is there, but greyed out. */
  off?: boolean
  run(): void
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

/** A list with its heading. */
const section = (name: string) => {
  const head = document.createElement('h3'),
    list = document.createElement('ul')
  head.textContent = name
  head.className = 'calls-head'
  list.className = 'calls-list'
  list.setAttribute('aria-label', name)
  return { head, list }
}

/** The app that calls vehicles and services. Returns a function that takes it away. */
export function createCallPanel(
  calls: Calls,
  sweeper: SweeperCall,
  helps: readonly HelpCall[],
  pizza: PizzaCall | undefined,
  rides: Rides,
  guide: Guide,
): () => void {
  const panel = document.createElement('div'),
    services = section('Dienste'),
    vehicles = section('Fahrzeuge'),
    shown = new Map<string, { row: HTMLElement; is: string }>()
  let leave = () => {},
    timer = 0
  panel.className = 'calls phone-page'
  for (const { head, list } of [services, vehicles]) panel.append(head, list)

  const lead = (name: string, at: Spot) => {
    guide.lead(name, at)
    leave()
  }
  /** The taxi, which comes with a driver. */
  const cab = (): Row[] => {
    const { current } = rides,
      picture = { kind: 'taxi', colour: 0 } as const,
      row = { id: 'taxi', picture, title: 'Taxi rufen' }
    if (!current) {
      const { free, near } = rides.offer()
      return [
        free
          ? {
              ...row,
              text: `ab ${FARE.start} Taler, mit Fahrer`,
              button: {
                icon: 'phone',
                label: 'Rufen',
                name: 'Taxi rufen',
                run: () => {
                  if (rides.call())
                    guide.say('Ein Taxi macht sich auf den Weg.')
                  fill()
                },
              },
            }
          : near
            ? {
                ...row,
                text: `Eins steht ${metres(guide.far(near))} von dir`,
                button: {
                  icon: 'pin',
                  label: 'Hin',
                  name: 'Zum Taxi',
                  run: () => lead('Taxi', near),
                },
              }
            : { ...row, text: 'Gerade ist keins frei.' },
      ]
    }
    const { vehicle, phase, inside, goal, far, open } = current,
      away = far === null ? '' : metres(far / M)
    return [
      {
        id: 'taxi-now',
        now: true,
        picture: vehicle ?? picture,
        title: inside
          ? 'Du sitzt im Taxi.'
          : phase === 'stands'
            ? 'Dein Taxi steht bereit.'
            : 'Dein Taxi kommt.',
        text: inside
          ? goal
            ? `Ziel: ${goal.name}`
            : 'Ohne festes Ziel'
          : phase === 'stands'
            ? `${away} von dir`
            : vehicle
              ? `Noch ${away}`
              : 'Es fährt gleich los.',
        button: open
          ? {
              icon: 'cross',
              label: 'Stopp',
              name: 'Taxi abbestellen',
              run: () => {
                rides.cancel()
                fill()
              },
            }
          : !inside && vehicle
            ? {
                icon: 'pin',
                label: 'Hin',
                name: 'Zum Taxi',
                run: () => lead('Taxi', vehicle),
              }
            : undefined,
      },
    ]
  }
  /** What the pizzeria brings. */
  const food = (): Row[] => {
    if (!pizza) return []
    const { current } = pizza,
      { free, seconds, door } = pizza.offer(),
      picture = { kind: 'scooter', colour: 0 } as const,
      row = { id: 'pizza', picture, title: 'Pizza bestellen' }
    if (!current)
      return [
        free
          ? {
              ...row,
              text: `ab 5 Taler, etwa ${Math.ceil((seconds + 15) / 10) * 10} s`,
              button: {
                icon: 'phone',
                label: 'Wählen',
                name: 'Pizza auswählen',
                run: () =>
                  guide.choose((name) =>
                    guide.say(
                      pizza.take(name)
                        ? `${nameOf(name)} bestellt. Sie ist schon im Ofen.`
                        : 'Gerade kann der Pizzabote nicht kommen.',
                    ),
                  ),
              },
            }
          : {
              ...row,
              text: `Hol sie dir selbst, ${metres(guide.far(door))} von dir`,
              button: {
                icon: 'pin',
                label: 'Hin',
                name: 'Zur Pizzeria',
                run: () => lead('Pizzeria', door),
              },
            },
      ]
    const { phase, vehicle, far, open } = current,
      left = current.seconds
    return [
      {
        id: 'pizza-now',
        now: true,
        picture,
        title:
          phase === 'bakes'
            ? 'Deine Pizza ist im Ofen.'
            : phase === 'comes'
              ? 'Deine Pizza kommt.'
              : 'Deine Pizza ist da.',
        text:
          phase === 'bakes'
            ? left
              ? `Noch ${left} Sekunden`
              : 'Der Bote kommt zu dir nach draußen.'
            : `${phase === 'comes' ? 'Noch ' : ''}${metres(far! / M)}${phase === 'comes' ? '' : ' von dir'}`,
        button:
          phase === 'waits'
            ? {
                icon: 'pin',
                label: 'Hin',
                name: 'Zum Pizzaboten',
                run: () => lead('Pizzabote', vehicle!),
              }
            : open
              ? {
                  icon: 'cross',
                  label: 'Stopp',
                  name: 'Pizza abbestellen',
                  run: () => {
                    pizza.cancel()
                    fill()
                  },
                }
              : undefined,
      },
    ]
  }
  /** What others do for the village when the player calls. */
  const help = (): Row[] => {
    const { current } = sweeper,
      { gully, near, sweeper: free, here } = sweeper.offer(),
      picture = { kind: 'sweeper', colour: 0 } as const
    if (current) {
      const { phase, far, open } = current
      return [
        {
          id: 'gully-now',
          now: true,
          picture,
          title:
            phase === 'works'
              ? 'Die Kehrmaschine ist da.'
              : 'Die Kehrmaschine kommt.',
          text:
            phase === 'works'
              ? 'Sie macht den Gully frei.'
              : far === null
                ? 'Sie fährt gleich los.'
                : `Noch ${metres(far / M)}`,
          button: open
            ? {
                icon: 'cross',
                label: 'Stopp',
                name: 'Kehrmaschine abbestellen',
                run: () => {
                  sweeper.cancel()
                  fill()
                },
              }
            : undefined,
        },
      ]
    }
    return [
      need({
        row: { id: 'gully', picture, title: 'Gully verstopft' },
        quiet: 'Gerade sind alle frei.',
        place: gully && { name: 'Verstopfter Gully', at: gully },
        near,
        free: !!free,
        pays: PAY.report,
        vehicle: 'Kehrmaschine',
        here,
        label: 'Melden',
        call: 'Verstopften Gully melden',
        run: () => sweeper.report(),
      }),
    ]
  }
  /** What can only be called from nearby; from further away the app leads there. */
  const need = (on: {
    row: Pick<Row, 'id' | 'picture' | 'title'>
    /** Said when there is nothing to do. */
    quiet: string
    place: { name: string; at: Spot } | null
    near: boolean
    free: boolean
    pays: number
    vehicle: string
    /** The vehicle, if it stands where the player can take it. */
    here: Spot | null
    label: string
    call: string
    run(): void
    led?(): void
  }): Row => {
    const { row, place, near, free, here, vehicle } = on,
      button = {
        icon: 'phone',
        label: on.label,
        name: on.call,
        off: !place || !near || !free,
        run: () => {
          on.run()
          fill()
        },
      },
      to = (name: string, at: Spot, led?: () => void) => ({
        icon: 'pin',
        label: 'Hin',
        name: `Hin: ${name}`,
        run: () => {
          led?.()
          lead(name, at)
        },
      })
    if (!place) return { ...row, text: on.quiet, button }
    if (!near)
      return {
        ...row,
        text: `${place.name}, ${metres(guide.far(place.at))} von dir`,
        button,
        below: to(place.name, place.at, on.led),
      }
    if (free)
      return { ...row, text: `${place.name}, +${on.pays} Taler`, button }
    return here
      ? {
          ...row,
          text: `${vehicle} steht ${metres(guide.far(here))} von dir`,
          button,
          below: to(vehicle, here),
        }
      : { ...row, text: `Gerade ist kein Wagen frei.`, button }
  }
  /** The fire brigade, the police and the craftspeople. */
  const crews = (): Row[] =>
    helps.map((help) => {
      const { crew, current } = help,
        { name, title, sample: picture, who, come, are } = crew
      if (!current) {
        const { job, near, vehicle, here } = help.offer()
        return need({
          row: { id: name, picture, title },
          quiet: 'Gerade ist nichts passiert.',
          place: job && { name: job.title, at: job.at },
          near,
          free: !!vehicle,
          pays: PAY.jobs.report!,
          vehicle: crew.vehicle,
          here,
          label: 'Rufen',
          call: `${title} rufen`,
          run: () => help.take(),
          led: () => help.led(),
        })
      }
      const { phase, far, open, vehicle } = current,
        comes = phase === 'waits' || phase === 'comes'
      return {
        id: `${name}-now`,
        now: true,
        picture: vehicle ?? picture,
        title: comes ? `${who} ${come}.` : `${who} ${are} da.`,
        text: !comes
          ? current.title
          : far === null
            ? `Gleich ${are === 'ist' ? 'fährt' : 'fahren'} sie los.`
            : `Noch ${metres(far / M)}`,
        button: open
          ? {
              icon: 'cross',
              label: 'Stopp',
              name: `${title} abbestellen`,
              run: () => {
                help.cancel()
                fill()
              },
            }
          : undefined,
      }
    })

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
      const { stop, seconds, name } = bus,
        minutes = Math.round((seconds ?? 0) / 60)
      all.push({
        id: 'bus',
        picture: { kind: 'bus', colour: 0 },
        title: 'Bus',
        text:
          seconds === null
            ? 'gerade keiner unterwegs'
            : minutes
              ? `${name} in ${minutes} min`
              : `${name} kommt gleich`,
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

  const build = ({ picture, title, text, now, button, below }: Row) => {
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
    const side = document.createElement('span')
    side.className = 'calls-buttons'
    for (const one of [button, below]) {
      if (!one) continue
      const b = document.createElement('button')
      b.type = 'button'
      b.dataset.icon = one.icon
      b.textContent = one.label
      b.disabled = !!one.off
      b.setAttribute('aria-label', one.name)
      side.append(b)
    }
    if (side.childElementCount) row.append(side)
    return row
  }

  /** Changes only what is different, so that no button goes away under a finger. */
  const fill = () => {
    const lists = [
      [services.list, [...cab(), ...help(), ...crews(), ...food()]],
      [vehicles.list, rows()],
    ] as const
    const all = lists.flatMap(([, some]) => some)
    for (const [id, { row }] of shown)
      if (!all.some((one) => one.id === id)) {
        row.remove()
        shown.delete(id)
      }
    for (const [list, some] of lists)
      some.forEach((one, n) => {
        const { picture, title, now, button, below } = one,
          is = JSON.stringify([
            picture.kind,
            picture.colour,
            title,
            now,
            button?.name,
            button?.off,
            below?.name,
          ])
        let old = shown.get(one.id)
        if (old?.is !== is) {
          const next = { row: build(one), is }
          old?.row.replaceWith(next.row)
          shown.set(one.id, (old = next))
        }
        const { row } = old,
          text = row.querySelector('div > span')!,
          buttons = row.querySelectorAll('button')
        if (text.textContent !== one.text) text.textContent = one.text
        ;[button, below].forEach((each, i) => {
          if (each) buttons[i].onclick = each.run
        })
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
