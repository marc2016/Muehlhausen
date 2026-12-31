import { expect, test, vi } from 'vitest'

import type { Side } from '../map/player'
import { type Ball, Football, heightOf, type Kick, LIFE, ME } from './football'

const M = 8

/** A pitch of 60 by 40 metres in an open meadow, with a wall at x = 100 metres. */
function village(self = 7) {
  let now = 0
  const sent: Kick[] = [],
    scored = vi.fn(),
    meadow = { blocked: (x: number) => x > 100 * M },
    game = new Football(
      {
        pitches: [
          ['tennis', 10, 10, 1, 0, 20, 10],
          ['soccer', 50, 50, 1, 0, 60, 40],
        ],
        goals: [
          [79, 50, 1, 0],
          [21, 50, -1, 0],
        ],
      },
      {
        ground: meadow,
        walls: meadow,
        tell: (kick) => sent.push(kick),
        kicked: vi.fn(),
        bounced: vi.fn(),
        scored,
      },
      now,
    ),
    man = { x: 0, y: 0, side: 2 as Side }
  return {
    game,
    man,
    sent,
    scored,
    now: () => now,
    ball: (id = -1): Ball | undefined =>
      [...game.all()].find((one) => one.id === id),
    /** Lets the player walk with this speed for so many seconds. */
    run(seconds: number, u = 0, v = 0) {
      for (let i = 0; i < Math.round(seconds * 50); i++) {
        now += 20
        man.x += u * 0.02
        man.y += v * 0.02
        game.update(0.02, now, man, null)
      }
    },
    drive(car: { x: number; y: number; angle: number; speed: number }) {
      game.update(0.02, (now += 20), null, {
        ...car,
        size: { length: 32, width: 14 },
      })
    },
    hear(kick: Partial<Kick>, by: number, age = 0, all?: true) {
      const ball = { ball: -1, x: 400, y: 400, u: 0, v: 0, ...kick, age, by }
      game.hear({ balls: [ball], all }, self, now)
    },
  }
}

test('a ball lies in the middle of each football pitch', () => {
  const { game } = village()
  expect([...game.all()]).toMatchObject([{ id: -1, x: 400, y: 400 }])
})

test('whoever walks into a ball keeps it at their feet', () => {
  const { man, run, ball, sent, game } = village()
  Object.assign(man, { x: 350, y: 402 })
  run(3, 78)
  expect(ball()!.x).toBeGreaterThan(man.x)
  expect(game.near(man)).toBe(ball())
  // Not a message for each picture.
  expect(sent.length).toBeGreaterThan(2)
  expect(sent.length).toBeLessThan(16)
  // Walking away from it does nothing.
  const { x } = ball()!
  run(1, -78)
  expect(ball()!.x - x).toBeLessThan(40)
})

test('a shot goes where the player looks, and further from a sprint', () => {
  const far = [0, 130].map((u) => {
    const { game, man, run, ball, now } = village()
    // Away from the goals.
    Object.assign(man, { x: 188, y: 200 })
    game.putDown(7, man, now())
    run(0.04, u)
    const from = ball(7)!.x
    game.shoot(man, now())
    expect(heightOf({ air: 0.2 })).toBeGreaterThan(5)
    man.x = 0
    run(5)
    expect(ball(7)).toMatchObject({ u: 0, v: 0 })
    return ball(7)!.x - from
  })
  expect(far[0]).toBeGreaterThan(150)
  expect(far[1]).toBeGreaterThan(far[0])
})

test('out of reach there is nothing to shoot', () => {
  const { game, man, now, sent } = village()
  Object.assign(man, { x: 300, y: 400 })
  expect(game.near(man)).toBeUndefined()
  game.shoot(man, now())
  expect(sent).toEqual([])
})

test('a ball comes back from a wall, and the kicker says where it stops', () => {
  const { game, man, run, ball, now, sent } = village()
  Object.assign(man, { x: 700, y: 200 })
  game.putDown(7, man, now())
  game.shoot(man, now())
  man.x = 0
  let most = 0
  for (let i = 0; i < 100; i++) {
    run(0.06)
    most = Math.max(most, ball(7)!.x)
  }
  expect(most).toBeGreaterThan(780)
  expect(most).toBeLessThanOrEqual(800)
  expect(ball(7)!.x).toBeLessThan(780)
  expect(sent.at(-1)).toMatchObject({ ball: 7, u: 0, v: 0 })
  expect(sent.at(-1)!.x).toBeCloseTo(ball(7)!.x, 0)
})

test('a goal counts once, and then the ball lies on the penalty spot', () => {
  const { game, man, run, ball, now, scored } = village()
  Object.assign(man, { x: 550, y: 400 })
  game.putDown(7, man, now())
  game.shoot(man, now())
  man.x = 0
  run(1)
  expect(scored).toHaveBeenCalledExactlyOnceWith(ball(7))
  run(4)
  expect(scored).toHaveBeenCalledOnce()
  expect(ball(7)).toMatchObject({ x: 68 * M, y: 400, u: 0, by: ME })
})

test('a ball beside the goal is no goal', () => {
  const { game, man, run, now, scored } = village()
  Object.assign(man, { x: 550, y: 440 })
  game.putDown(7, man, now())
  game.shoot(man, now())
  run(3)
  expect(scored).not.toHaveBeenCalled()
})

test('a vehicle pushes the ball ahead, but not while it stands', () => {
  const { drive, ball } = village(),
    car = { x: 382, y: 402, angle: 0 }
  drive({ ...car, speed: 0 })
  expect(ball()!.u).toBe(0)
  drive({ ...car, speed: 80 })
  expect(ball()!.u).toBeGreaterThan(80)
})

test('the ball of the player goes back into the bag', () => {
  const { game, man, now, ball, sent } = village()
  expect(game.putDown(7, man, now())).toBe(true)
  expect(ball(7)).toMatchObject({ x: 12, y: 0 })
  game.pickUp(7)
  expect(ball(7)).toBeUndefined()
  expect(sent.at(-1)).toMatchObject({ ball: 7, gone: true })
  Object.assign(man, { x: 900 })
  expect(game.putDown(7, man, now())).toBe(false)
})

test('the kick of somebody else rolls as it does for them', () => {
  const here = village(),
    there = village()
  Object.assign(there.man, { x: 388, y: 400 })
  there.game.shoot(there.man, there.now())
  there.man.x = 0
  const [kick] = there.sent
  there.run(4)
  here.hear(kick, 3)
  expect(here.sent).toEqual([])
  here.run(4)
  expect(here.ball()!.x).toBeCloseTo(there.ball()!.x, 0)
  expect(here.sent).toEqual([])

  // Whoever comes later sees where it is by now.
  const late = village()
  late.hear(kick, 3, 10_000, true)
  expect(late.ball()!.x).toBeCloseTo(there.ball()!.x, 0)
})

test('an echo changes nothing, unless somebody else kicked in between', () => {
  const { game, man, hear, ball, now, sent } = village()
  Object.assign(man, { x: 388, y: 400 })
  game.shoot(man, now())
  hear({ x: 390 }, 7)
  expect(ball()!.u).toBeGreaterThan(200)
  hear({ u: -90 }, 3)
  expect(ball()).toMatchObject({ u: -90, by: 3 })
  hear(sent[0], 7)
  expect(ball()).toMatchObject({ by: ME, u: sent[0].u })
})

test('a correction is glided to, and the ball stays the same object', () => {
  const { hear, ball, run } = village(),
    before = ball()!
  hear({ x: 420 }, 3)
  expect(ball()).toBe(before)
  expect(before).toMatchObject({ x: 420, aside: { x: -20 } })
  run(1)
  expect(Math.abs(before.aside.x)).toBeLessThan(0.1)
})

test('a goal of somebody else is cheered at once', () => {
  const { hear, scored, run, ball } = village()
  hear({ x: 620, u: 200 }, 3)
  run(0.5)
  hear({ x: 638 }, 3)
  run(0.5)
  expect(scored).toHaveBeenCalledOnce()
  hear({ x: 544 }, 3)
  run(3)
  expect(scored).toHaveBeenCalledOnce()
  expect(ball()!.x).toBe(544)
})

test('what the server does not know any more is back where it belongs', () => {
  const { game, hear, ball, man, now } = village()
  hear({ x: 500 }, 3)
  game.putDown(7, man, now())
  game.hear({ balls: [], all: true }, 7, now())
  expect(ball()!.x).toBe(400)
  expect(ball(7)).toBeUndefined()
})

test('a ball that nobody touches goes back', () => {
  const { game, hear, ball, man, now } = village()
  hear({ x: 500 }, 3)
  game.putDown(7, man, now())
  game.update(0.02, now() + LIFE + 1, null, null)
  expect(ball()!.x).toBe(400)
  expect(ball(7)).toBeUndefined()
})
