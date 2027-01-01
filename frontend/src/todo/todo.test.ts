import { expect, test } from 'vitest'

import type { SeasonName } from '../map/art'
import type { Mark } from '../marks/marks'
import { bottleTasks, Chores, partyTasks, type Village } from './chores'
import { LINGER, type Task, Todo } from './todo'

const task = (id: string): Task => ({ id, title: id, text: '' })
const ids = (tasks: readonly Task[]) => tasks.map(({ id }) => id)

test('a task that its source no longer has is over, and forgotten later', () => {
  const todo = new Todo()
  let open = [task('a'), task('b')]
  todo.add(() => open)
  todo.add(() => [task('c')])
  expect(todo.update(0)).toBe(true)
  expect(ids(todo.open)).toEqual(['a', 'b', 'c'])
  open = [task('b')]
  expect(todo.update(0.5)).toBe(false)
  todo.update(1)
  expect(ids(todo.open)).toEqual(['b', 'c'])
  expect(ids(todo.over)).toEqual(['a'])
  todo.update(1 + LINGER)
  expect(todo.over).toEqual([])
})

test('a task that comes back is open and not over', () => {
  const todo = new Todo()
  let open = [task('a')]
  todo.add(() => open)
  todo.update(0)
  open = []
  todo.update(1)
  open = [task('a')]
  todo.update(2)
  expect(ids(todo.open)).toEqual(['a'])
  expect(todo.over).toEqual([])
})

test('a job that is given up does not count as solved', () => {
  const todo = new Todo()
  let on = true
  todo.add(() => (on ? [{ ...task('fire'), cancel: () => (on = false) }] : []))
  todo.update(0)
  todo.cancel(todo.open[0])
  expect(todo.open).toEqual([])
  todo.update(0.1)
  expect(todo.open).toEqual([])
  expect(todo.over).toEqual([])
})

const HOUR = 3600
let now = 1e6 * HOUR
function village(season: SeasonName, land = 'grass') {
  now = 1e6 * HOUR
  const marks: Mark[] = [],
    dug = Array<number>(12).fill(0),
    worked = { soil: 'none' as 'none' | 'stubble' },
    it: Village = {
      map: {
        left: 0,
        W: 400,
        H: 400,
        cover: () => land,
        edge: (ch) => (ch === 1 && land === 'grass' ? -5 : 5),
        walk: () => 5,
        street: () => 'Hellweg',
      },
      marks: { all: () => marks },
      treasures: {
        at: (slot) => ({ spot: { x: 900, y: 900 }, dug: dug[slot] }),
      },
      fields: { at: () => ({ soil: worked.soil, cover: 'none' }) },
      doors: Array.from({ length: 50 }, (_, i) => ({
        x: 200 + i * 50,
        y: 500,
        street: 'Hellweg',
      })),
      season: () => season,
      now: () => now,
    }
  return { it, marks, dug, worked }
}
const titled = (chores: Chores, title: string) =>
  chores.tasks().filter((one) => one.title === title)

test('snow lies in front of two doors until it is cleared or somebody else did it', () => {
  const { it, marks } = village('winter'),
    chores = new Chores(it),
    snow = () => titled(chores, 'Schnee schippen')
  const [first, second] = snow()
  expect(second).toBeDefined()
  // Everybody has the same chores.
  expect(new Chores(it).tasks()).toEqual(chores.tasks())
  for (let i = 0; i < 4; i++)
    marks.push({
      id: i,
      kind: 'cleared',
      sort: 0,
      x: first.at!.x + i,
      y: first.at!.y + 9,
      born: 0,
    })
  expect(ids(snow())).not.toContain(first.id)
  marks.length = 0
  now += HOUR
  expect(ids(snow())).not.toContain(first.id)
  expect(ids(snow())).not.toContain(second.id)
  expect(snow()).toHaveLength(2)
})

test('there is no snow in summer, but corn to reap until it is reaped', () => {
  const { it, worked } = village('sommer', 'wheat'),
    chores = new Chores(it)
  expect(titled(chores, 'Schnee schippen')).toEqual([])
  expect(titled(chores, 'Getreide dreschen')).toHaveLength(1)
  worked.soil = 'stubble'
  expect(titled(chores, 'Getreide dreschen')).toEqual([])
})

test('a rumour leads near a treasure and ends when that one is dug up', () => {
  const { it, dug } = village('winter'),
    chores = new Chores(it),
    [rumour] = titled(chores, 'Schatz suchen'),
    { x, y } = rumour.at!
  expect(Math.hypot(x - 900, y - 900)).toBeLessThan(96)
  dug.fill(1)
  expect(titled(chores, 'Schatz suchen')).toEqual([])
})

test('rockets and bottles are there only as long as some are left', () => {
  const eve = new Date('2026-12-31T20:00Z'),
    later = new Date('2027-01-01T00:20Z')
  expect(partyTasks(true, eve, 3)[0].id).toBe(partyTasks(true, later, 1)[0].id)
  expect(partyTasks(false, eve, 3)).toEqual([])
  expect(partyTasks(true, later, 0)).toEqual([])
  expect(bottleTasks(1e12, 1)[0].text).toContain('Eine liegt')
  expect(bottleTasks(1e12, 0)).toEqual([])
})
