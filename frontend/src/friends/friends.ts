import { ask } from '../account/account'
import type { Present } from '../online/others'
import type { KindName } from '../vehicles/kinds'

/** Somebody on the player's list, as the server knows them. */
export interface Friend {
  account: number
  name: string
  avatar?: unknown
  /** Have they added the player, too? */
  mutual?: boolean
}

/** A line of the list. */
export interface Row {
  account: number
  name: string
  friend: boolean
  /** Missing if they are not in the village. */
  here?: Present
  /** For the face of whoever is not here. */
  avatar?: unknown
}

const DRIVES: Record<string, string> = {
  tractor: 'fährt Traktor',
  combine: 'fährt Mähdrescher',
  giant: 'fährt Traktor',
  beet: 'fährt Rübenroder',
  sweeper: 'fährt Kehrmaschine',
  smallSweeper: 'fährt Kehrmaschine',
  horseVan: 'fährt Pferdetransporter',
  chopper: 'fährt Feldhäcksler',
  telehandler: 'fährt Teleskoplader',
  bus: 'fährt Bus',
  taxi: 'fährt Taxi',
  taxiVan: 'fährt Taxi',
  fire: 'fährt Feuerwehr',
  tow: 'fährt Abschlepper',
  lorry: 'fährt LKW',
  dumper: 'fährt Kipplaster',
  unit: 'fährt Sattelzug',
  landau: 'fährt Kutsche',
  prairie: 'fährt Planwagen',
  gig: 'fährt Kutsche',
  kart: 'fährt Go-Kart',
  scooter: 'fährt Roller',
  forklift: 'fährt Gabelstapler',
  heavyForklift: 'fährt Gabelstapler',
  palletJack: 'schiebt Hubwagen',
  bicycle: 'fährt Fahrrad',
  postBike: 'fährt Postrad',
  skateboard: 'fährt Skateboard',
  skates: 'fährt Inliner',
  sled: 'fährt Schlitten',
  barrow: 'schiebt Schubkarre',
  police: 'fährt Polizeiauto',
  policeVan: 'fährt Polizeiauto',
  ambulance: 'fährt Rettungswagen',
  doctor: 'fährt Notarztwagen',
  policeHelicopter: 'fliegt Hubschrauber',
  rescueHelicopter: 'fliegt Hubschrauber',
  sleigh: 'fliegt den Weihnachtsschlitten',
  gritter: 'fährt Räumfahrzeug',
  smallGritter: 'fährt Räumfahrzeug',
  parcelVan: 'fährt Postauto',
  garbage: 'fährt Müllwagen',
  cleaner: 'fährt Stadtreinigung',
}

/** What somebody does who drives this. */
export const driving = (kind: KindName) => DRIVES[kind] ?? 'fährt Auto'

/** The player's friends, as the server keeps them. */
export class Friends {
  private list: Friend[] = []
  /** Changes that were asked for after an answer was sent make that answer old. */
  private asked = 0

  has(account: number | undefined): boolean {
    return this.list.some((friend) => friend.account === account)
  }

  /** The names of the friends among them who get what the player writes to friends, and of the others. */
  circle(present: Present[]): { here: string[]; waiting: string[] } {
    const names = (mutual: boolean) =>
      present
        .filter(({ account }) =>
          this.list.some(
            (one) => one.account === account && !!one.mutual === mutual,
          ),
        )
        .map(({ name }) => name)
        .sort((a, b) => a.localeCompare(b, 'de'))
    return { here: names(true), waiting: names(false) }
  }

  async load() {
    const mine = ++this.asked,
      list = await ask<Friend[]>('GET', 'friends')
    if (mine === this.asked && Array.isArray(list)) this.list = list
  }

  async add(account: number) {
    await ask<void>('PUT', `friends/${account}`)
    await this.load()
  }

  async remove(account: number) {
    await ask<void>('DELETE', `friends/${account}`)
    await this.load()
  }

  /**
   * The friends who are here, the nearest first, then the others, and at the end
   * whoever else is in the village.
   */
  rows(present: Present[], man: { x: number; y: number }): Row[] {
    const far = ({ x, y }: Present) => Math.hypot(x - man.x, y - man.y),
      near = [...present].sort((a, b) => far(a) - far(b)),
      row = (here: Present, friend: boolean): Row => ({
        account: here.account,
        name: here.name,
        friend,
        here,
      }),
      ids = new Set(present.map(({ account }) => account))
    return [
      ...near.filter((p) => this.has(p.account)).map((p) => row(p, true)),
      ...this.list
        .filter(({ account }) => !ids.has(account))
        .map(({ account, name, avatar }) => ({
          account,
          name,
          friend: true,
          avatar,
        })),
      ...near.filter((p) => !this.has(p.account)).map((p) => row(p, false)),
    ]
  }
}
