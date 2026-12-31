import type { Home } from './animals'
import { hash } from './art'

/**
 * How many of the homes of animals are lived in, from 0 to 1. This one number makes the
 * village fuller or emptier; herds, deer and the stork nest are always there.
 */
export const LIVELY = 0.6

/** Leaves out some homes, always the same ones, so that every kind still lives somewhere. */
export const fewer = (homes: Home[], share = LIVELY): Home[] =>
  homes.filter((home, i) => home.always || hash(i, home.x, 251) < share)
