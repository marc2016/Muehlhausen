import type { KindName } from '../vehicles/kinds'

export type OrderId = 'estate' | 'small' | 'tractor' | 'tow' | 'air'

/** What can be called with the phone. */
export interface Order {
  id: OrderId
  name: string
  /** One of these comes. */
  kinds: readonly KindName[]
  /** After so many seconds it is there. */
  wait: number
  /** What the list says about it; without it that is the time. */
  about?: string
}

/** This is the place to change how long the player waits, or what can be called. */
export const ORDERS: readonly Order[] = [
  { id: 'estate', name: 'Kombi', kinds: ['estate'], wait: 40 },
  { id: 'small', name: 'Kleinwagen', kinds: ['tiny'], wait: 30 },
  { id: 'tractor', name: 'Traktor', kinds: ['tractor'], wait: 60 },
  { id: 'tow', name: 'Abschlepper', kinds: ['tow'], wait: 60 },
  {
    id: 'air',
    name: 'Hubschrauber',
    kinds: ['rescueHelicopter', 'policeHelicopter'],
    wait: 45,
    about: 'landet auf Wiesen',
  },
]
