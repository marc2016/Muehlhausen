// So zeichnet das Spiel heute: kleine Modelle in 32 Richtungen. Zum Vergleich.
import { type Look } from '../src/map/art'
import { pusher } from '../src/vehicles/barrow'
import { teamHorse } from '../src/vehicles/carriage'
import { ROTOR, rotor } from '../src/vehicles/helicopter'
import { COATS } from '../src/vehicles/horsetrailer'
import { type Kind, KINDS, type KindName } from '../src/vehicles/kinds'
import {
  HEADINGS,
  type Model,
  painting,
  type Picture,
  prepare,
} from '../src/vehicles/model'
import { clothes } from '../src/vehicles/rider'
import type { Pic } from './flat'

export type Part = [pic: Pic, x: number, y: number]
interface Job {
  ready?: Part[]
  steps: (() => (until: number) => Picture | undefined)[]
  at: [number, number][]
  models: Model[]
  run?: (until: number) => Picture | undefined
  done: Picture[]
}
const jobs = new Map<string, Job>()
export interface Want {
  kind: KindName
  heading: number
  f: number
  driven: boolean
  colour: number
  jump: boolean
  blue: number
}
export function today(
  w: Want,
  look: Look,
): { parts?: Part[]; work(until: number): boolean } {
  const key = Object.values(w).join()
  let job = jobs.get(key)
  if (!job) {
    const k = KINDS[w.kind] as Kind,
      tones = {
        ...COATS,
        ...k.colours[w.colour % k.colours.length],
        ...(w.driven ? clothes(look).tones : {}),
        ...(k.blue && (k.blue[w.blue] ?? k.blue[2])),
      },
      a = (w.heading / HEADINGS) * Math.PI * 2,
      c = Math.cos(a),
      s = Math.sin(a),
      who = w.driven ? look : undefined,
      list = w.jump && k.jump ? k.jump : w.driven ? k.driven : [k.empty],
      model = k.pushed || k.walked ? k.empty : list[w.f % list.length],
      parts: [Model, number, number, boolean][] = k.team
        ? [
            [model, k.team.body, 0, true],
            [k.team.pole.model, k.team.pole.at, 0, false],
            ...k.team.horses.map(
              ([x, y], i): [Model, number, number, boolean] => [
                teamHorse(
                  k.team!.coats[w.colour % k.team!.coats.length][i],
                  w.driven ? w.f : 0,
                ),
                x,
                y,
                false,
              ],
            ),
          ]
        : [[model, 0, 0, true]]
    if (s < -0.01 && k.team) parts.push(parts.shift()!)
    job = {
      models: parts.map(([m]) => m),
      at: parts.map(([, x, y]) => [x * c - y * s, x * s + y * c]),
      done: [],
      steps: parts.map(
        ([m, , , own]) =>
          () =>
            painting(m, w.heading, tones, undefined, own ? who : undefined),
      ),
    }
    if (k.flies) {
      job.models.push(rotor)
      job.at.push([ROTOR.along * c, ROTOR.along * s - ROTOR.height])
      job.steps.push(() =>
        painting(
          rotor,
          (w.heading + (w.driven ? w.f * 2 : 0)) % HEADINGS,
          {},
          'body',
        ),
      )
    }
    jobs.set(key, job)
  }
  const j = job
  return {
    parts: j.ready,
    work(until) {
      if (j.ready) return true
      if (!j.models.every((m) => prepare(m, until))) return false
      while (j.done.length < j.steps.length) {
        j.run ??= j.steps[j.done.length]()
        const p = j.run(until)
        if (!p) return false
        j.done.push(p)
        j.run = undefined
      }
      const part = (p: Picture, x: number, y: number): Part => [
        { c: p.canvas, dx: p.dx, dy: p.dy },
        x,
        y,
      ]
      j.ready = j.done.map((p, i) => part(p, ...j.at[i]))
      const k = KINDS[w.kind] as Kind
      if (w.driven && (k.pushed || k.walked)) {
        const q = pusher(look, w.heading, w.f, k.walked),
          back = [part(q.figure, q.x, q.y)],
          arms = part(q.arms, q.x, q.y)
        j.ready =
          q.y > 2 ? [...j.ready, ...back, arms] : [...back, ...j.ready, arms]
      }
      return true
    },
  }
}
