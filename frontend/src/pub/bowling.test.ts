import { describe, expect, it } from 'vitest'

import { Bowling, comment, THROWS } from './bowling'

const LANE = { x: 100, half: 25 }

/** Waits so long, throws and waits for the score. */
function bowl(game: Bowling, aim: number, strength = 1.1) {
  game.update(aim)
  game.press()
  game.update(strength)
  game.press()
  for (let i = 0; i < 1000; i++) {
    const { scored } = game.update(1 / 60)
    if (scored !== undefined) return scored
  }
  throw new Error('The throw never ended')
}

describe('Bowling', () => {
  it('knocks pins over with a straight ball', () => {
    const game = new Bowling(LANE)
    expect(bowl(game, 0)).toBeGreaterThan(2)
    expect(game.gutter).toBe(false)
  })

  it('misses everything from the gutter', () => {
    const game = new Bowling(LANE)
    // A quarter of a swing is as far to the side as it goes.
    expect(bowl(game, 0.55)).toBe(0)
    expect(comment(game)).toMatch(/^Pudel!/)
  })

  it('can knock over all nine', () => {
    let best = 0
    for (let aim = 0; aim < 0.3; aim += 0.01)
      for (const strength of [0, 0.3, 0.6, 1.1])
        best = Math.max(best, bowl(new Bowling(LANE), aim, strength))
    expect(best).toBe(9)
  })

  it('ends after five throws and adds them up', () => {
    const game = new Bowling(LANE)
    let sum = 0
    for (let i = 0; i < THROWS; i++) {
      expect(game.stage).toBe('aim')
      expect(game.pins.some(({ down }) => down)).toBe(false)
      sum += bowl(game, 0)
      game.update(1.4)
    }
    expect(game.stage).toBe('over')
    expect(game.total).toBe(sum)
    expect(comment(game)).toContain(`Zusammen ${sum} Holz`)
  })
})
