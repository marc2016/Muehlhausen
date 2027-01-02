import { flat, type Dir } from './flat'
import { KINDS, type KindName } from '../src/vehicles/kinds'
import { P, person } from '../src/map/art'
const q = new URLSearchParams(location.search),
  list =
    q.get('k')?.split(',') ??
    Object.keys(KINDS).slice(+q.get('a')!, +q.get('b')!)
const z = +(q.get('z') ?? 1.5),
  t0 = performance.now()
for (const k of list as KindName[]) {
  const e = document.createElement('div')
  e.append(k, document.createElement('br'))
  for (const d of [2, 1, 0, 3] as Dir[]) {
    const { c } = flat({ kind: k, d, f: 1, driven: !q.has('empty') }, P.du)
    c.style.width = c.width * z + 'px'
    e.append(c)
  }
  document.body.append(e)
}
const c = person(P.du, 0, 0)
c.style.width = c.width * z + 'px'
document.body.append(c)
document.title = 'ready ' + Math.round(performance.now() - t0)
