import { describe, expect, it } from 'vitest'

import {
  animalsOf,
  artZoom,
  crowd,
  placeGate,
  type Plot,
  skyAt,
  street,
} from './plan'
import { Walker } from './walkers'

describe('the size of the village', () => {
  it('is a whole number of pixels, smaller than those of the logo', () => {
    for (const height of [640, 750, 1080, 1170, 2160, 2532])
      for (const title of [1, 2, 3, 4, 7]) {
        const zoom = artZoom(height, title)
        expect(Number.isInteger(zoom)).toBe(true)
        expect(zoom).toBeGreaterThanOrEqual(1)
        expect(zoom).toBeLessThanOrEqual(title)
      }
  })
  it('is larger on a phone held upright than on one held sideways', () => {
    expect(artZoom(2532, 3)).toBeGreaterThan(artZoom(750, 3))
  })
})

describe('the street', () => {
  const widthOf = (plot: Plot) => (typeof plot === 'number' ? 180 : 90)
  it.each([300, 585, 1280, 3440])('fills %i pixels without gaps', (width) => {
    const plots = street(width, widthOf)
    expect(plots[0].x).toBeLessThanOrEqual(0)
    plots.forEach(({ plot, x }, i) =>
      i < plots.length - 1
        ? expect(plots[i + 1].x).toBe(x + widthOf(plot))
        : expect(x + widthOf(plot)).toBeGreaterThanOrEqual(width),
    )
  })
})

describe('season and time', () => {
  it('leaves the farm animals in the stable at night', () => {
    expect(animalsOf('sommer', 0)).toContain('cow')
    expect(animalsOf('sommer', 1)).not.toContain('cow')
  })
  it('has fewer people and no birds at night', () => {
    const day = crowd(1200, { night: 0 }),
      night = crowd(1200, { night: 1 })
    expect(night.people).toBeLessThan(day.people)
    expect(night.birds).toBe(0)
    expect(crowd(300, { night: 1 }).people).toBeGreaterThan(0)
  })
  it('changes the sky without a jump', () => {
    expect(skyAt(30, 'sommer')).toEqual(skyAt(60, 'sommer'))
    expect(skyAt(-20, 'sommer')).toEqual(skyAt(-20, 'winter'))
    expect(skyAt(0, 'sommer')).toEqual(skyAt(-0.0001, 'winter'))
  })
})

describe('walkers', () => {
  it('cross the screen, rest now and then, and leave it', () => {
    const who = new Walker('person', { x: -50, y: 0, side: 2 }, () => 0.5)
    let rests = 0
    for (let i = 0; i < 6000 && !who.out(600); i++) {
      const { x } = who
      who.update(0.05)
      if (who.x === x) rests++
      else expect(who.x).toBeGreaterThan(x)
    }
    expect(who.out(600)).toBe(true)
    expect(rests).toBeGreaterThan(0)
  })
})

describe('the window for signing in', () => {
  it('stands below the sign, which slides up and stays in view', () => {
    const { sign, panel } = placeGate(844, 224, 102, 400)
    expect(sign).toBeLessThan(224)
    expect(sign).toBeGreaterThanOrEqual(0)
    expect(panel).toBeGreaterThanOrEqual(sign + 102)
    expect(panel + 400).toBeLessThanOrEqual(844)
  })
  it('makes the sign slide up also when there is plenty of room', () => {
    expect(placeGate(1200, 200, 100, 200).sign).toBe(100)
  })
  it('takes the whole screen when there is no room for both', () => {
    const { sign, panel } = placeGate(390, 8, 102, 340)
    expect(sign).toBeLessThan(-102)
    expect(panel).toBeGreaterThanOrEqual(12)
    expect(panel + 340).toBeLessThanOrEqual(390)
  })
  it('keeps clear of the notch and the home indicator', () => {
    const safe = { top: 59, bottom: 34 },
      both = placeGate(852, 230, 102, 480, safe),
      alone = placeGate(852, 230, 102, 640, safe)
    expect(both.sign).toBeGreaterThanOrEqual(59)
    expect(both.panel + 480).toBeLessThanOrEqual(852 - 34)
    expect(alone.sign).toBeLessThan(-102)
    expect(alone.panel).toBeGreaterThanOrEqual(59 + 12)
    expect(alone.panel + 640).toBeLessThanOrEqual(852 - 34)
  })
})
