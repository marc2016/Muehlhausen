import { expect, test, vi } from 'vitest'

import {
  type Around,
  FLIGHT,
  heightOf,
  Snowballs,
  type Target,
} from './snowballs'

const village = (
  targets: Target[] = [],
  wall: Around['wall'] = () => false,
) => ({
  wall,
  targets: () => targets,
  tell: vi.fn<Around['tell']>(),
  thrown: vi.fn<Around['thrown']>(),
  burst: vi.fn<Around['burst']>(),
})
const man = () => ({ x: 100, y: 100, side: 2 as const })
const run = (snow: Snowballs, seconds: number, me = man()) => {
  for (let t = 0; t < seconds; t += 0.02) snow.update(0.02, me)
}

test('a snowball flies about twelve metres ahead and bursts', () => {
  const around = village(),
    snow = new Snowballs(around)
  snow.toss(man())
  expect(around.tell).toHaveBeenCalledExactlyOnceWith({
    x: 100,
    y: 100,
    u: 160,
    v: 0,
  })
  run(snow, 0.3)
  expect(snow.balls).toHaveLength(1)
  expect(heightOf(snow.balls[0])).toBeGreaterThan(10)
  run(snow, 0.5)
  expect(snow.balls).toHaveLength(0)
  const [ball, hit] = around.burst.mock.calls[0]
  expect(hit).toBeNull()
  expect(ball.x / 8 - 12.5).toBeCloseTo(12.4, 0)
  expect(ball.y).toBe(100)
  // Nothing of it stays on the ground.
  expect(snow.splats).toHaveLength(0)
  run(snow, 1)
  expect(snow.puffs).toHaveLength(0)
})

test('it flies where the player walks, and further from a sprint', () => {
  const around = village(),
    snow = new Snowballs(around),
    me = man()
  const walk = (pace: number) => {
    snow.update(0.02, me)
    me.y -= pace * 0.02
    snow.update(0.02, me)
    snow.toss(me)
    return around.tell.mock.lastCall![0]
  }
  const slow = walk(78),
    fast = walk(140)
  expect(slow.u).toBeCloseTo(0)
  expect(slow.v).toBe(-160)
  expect(fast.v).toBeLessThan(-200)
})

test('it bursts on a wall and leaves snow there for a while', () => {
  const around = village([], (x) => x > 130),
    snow = new Snowballs(around)
  snow.toss(man())
  run(snow, FLIGHT)
  expect(around.burst.mock.calls[0][0].x).toBeLessThan(135)
  expect(snow.splats).toMatchObject([{ on: null }])
  run(snow, 10)
  expect(snow.splats).toHaveLength(0)
})

test('it turns towards somebody about there, but not to the side', () => {
  const ahead = { x: 160, y: 118 },
    aside = { x: 100, y: 150 },
    around = village([
      { body: aside, kind: 'player' },
      { body: ahead, kind: 'player' },
    ]),
    snow = new Snowballs(around)
  snow.toss(man())
  run(snow, 0.7)
  expect(around.burst.mock.calls[0][1]!.body).toBe(ahead)
  expect(snow.splats).toMatchObject([{ on: ahead }])
  run(snow, 5)
  expect(snow.splats).toHaveLength(0)
})

test('snow does not stay in the air when somebody goes away', () => {
  const body = { x: 140, y: 100 },
    targets: Target[] = [{ body, kind: 'player' }],
    snow = new Snowballs(village(targets))
  snow.toss(man())
  run(snow, 0.5)
  expect(snow.splats).toHaveLength(1)
  targets.pop()
  run(snow, 0.1)
  expect(snow.splats).toHaveLength(0)
})

test('a passer-by throws back, and one can dodge it', () => {
  const me = man(),
    body = { x: 150, y: 100 },
    around = village([
      { body: me, kind: 'me' },
      { body, kind: 'villager', answers: true },
    ]),
    snow = new Snowballs(around, () => 0.5)
  const hitBack = () => {
    snow.toss(me)
    run(snow, 0.5, me)
    expect(around.burst.mock.lastCall![1]!.body).toBe(body)
    run(snow, 1.1, me)
    expect(snow.balls).toMatchObject([{ kind: 'villager', by: body }])
  }
  hitBack()
  run(snow, 1, me)
  expect(around.burst.mock.lastCall![1]).toMatchObject({ kind: 'me' })
  // The others have other passers-by, so only the throw of the player is told.
  expect(around.tell).toHaveBeenCalledOnce()

  hitBack()
  me.y += 20
  run(snow, 1, me)
  expect(around.burst.mock.lastCall![1]).toBeNull()

  // Nobody runs after the player.
  me.y = 100
  snow.toss(me)
  run(snow, 0.5, me)
  me.x = -100
  run(snow, 3, me)
  expect(around.thrown).toHaveBeenCalledTimes(5)
})

test('the snowball of another player hits this one, not the villagers here', () => {
  const me = man(),
    by = { x: 170, y: 100 },
    around = village([
      { body: me, kind: 'me' },
      { body: by, kind: 'player' },
      { body: { x: 140, y: 100 }, kind: 'villager', answers: true },
    ]),
    snow = new Snowballs(around)
  snow.hear({ x: 170, y: 100, u: -160, v: 0 }, by)
  run(snow, 1, me)
  expect(around.burst).toHaveBeenCalledOnce()
  expect(around.burst.mock.calls[0][1]).toMatchObject({ kind: 'me' })
  expect(around.tell).not.toHaveBeenCalled()
})
