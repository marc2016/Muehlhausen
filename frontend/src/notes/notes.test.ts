import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { Account } from '../account/account'
import { newId, type Note, notesText } from './note'
import { lines } from './picture'
import { type Claude, deviceStore, openStore } from './stores'

const note = (id: string, at: string): Note => ({
  id,
  text: `Notiz ${id}`,
  x: 512.4,
  y: 830.6,
  street: 'Hellweg',
  facing: 'Norden',
  at,
  version: '1.2.3',
})
const early = note('b', '2026-12-31T04:00:00Z'),
  late = note('a', '2026-12-31T05:00:00Z')

let kept: Map<string, string>
beforeEach(() => {
  kept = new Map()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => kept.set(key, value),
  })
})
afterEach(() => vi.unstubAllGlobals())

const answer = (status: number, body: unknown = []) => {
  const fetch = vi.fn(async (_url: string, _init: RequestInit) =>
    Response.json(body, { status }),
  )
  vi.stubGlobal('fetch', fetch)
  return fetch
}

describe('the text for copying', () => {
  it('names the place of every note', () => {
    const text = notesText([early, late])
    expect(text).toContain('1. Notiz b')
    expect(text).toContain('2. Notiz a')
    expect(text).toContain(
      'Hellweg, x 512 m, y 831 m, Blick nach Norden, 31.12.2026',
    )
  })

  it('names no direction for a place that was tapped', () => {
    expect(notesText([{ ...early, facing: '' }])).toContain(
      'Hellweg, x 512 m, y 831 m, 31.12.2026',
    )
  })

  it('breaks into lines below a picture', () => {
    expect(lines('eins zwei drei\nvier', 9, (text) => text.length)).toEqual([
      'eins zwei',
      'drei',
      'vier',
    ])
  })

  it('has ids the server accepts', () => {
    expect(newId()).toMatch(/^[0-9a-f]{32}$/)
    expect(newId()).not.toBe(newId())
  })
})

describe('with the server', () => {
  const player = (role: Account['role']): Account => ({
    id: 1,
    name: 'Anna',
    role,
    hasAddress: true,
  })

  it('offers nothing to anybody but admins', async () => {
    const fetch = answer(200)
    expect(await openStore(undefined, null)).toBeNull()
    expect(await openStore(undefined, player('player'))).toBeNull()
    expect(await openStore(undefined, player('moderator'))).toBeNull()
    expect(fetch).not.toHaveBeenCalled()
  })

  it('keeps the notes of admins, and says when that fails', async () => {
    const fetch = answer(200, [early]),
      store = (await openStore(undefined, player('admin')))!
    expect(await store.list()).toEqual([early])
    await store.save(late)
    const [url, init] = fetch.mock.lastCall!
    expect(url).toBe('/api/notes/a')
    expect(init).toMatchObject({ method: 'PUT' })
    answer(502)
    await expect(store.save(early)).rejects.toThrow('502')
  })
})

describe('in the preview', () => {
  const preview = (canEdit: boolean | null, db: boolean) => {
    const docs = new Map<string, object>()
    const claude = {
      use: async (name: string) =>
        name === 'user'
          ? { canEdit: () => canEdit }
          : db
            ? {
                collection: () => ({
                  get: async () => ({
                    docs: [...docs.values()].map((d) => ({ data: () => d })),
                  }),
                  doc: (id: string) => ({
                    set: async (d: object) => void docs.set(id, d),
                    delete: async () => void docs.delete(id),
                  }),
                }),
              }
            : null,
    } as unknown as Claude
    return claude
  }

  it.each([
    ['the database of the artifact', true],
    ['the device', false],
  ])('keeps notes in %s', async (_name, db) => {
    const store = await openStore(preview(true, db), null)
    if (!store) throw new Error('Not open')
    expect(store.shared).toBe(db)
    await store.save(late)
    await store.save(early)
    await store.save(early)
    expect(await store.list()).toEqual([early, late])
    await store.remove('b')
    expect(await store.list()).toEqual([late])
  })

  it('keeps the words if the device has no room for the picture', async () => {
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => kept.get(key) ?? null,
      setItem: (key: string, value: string) => {
        if (value.length > 1000) throw new Error('Full')
        kept.set(key, value)
      },
    })
    const store = deviceStore()
    await store.save({ ...early, picture: 'x'.repeat(2000) })
    expect(await store.list()).toEqual([{ ...early, picture: null }])
  })

  it('offers nothing to visitors', async () => {
    expect(await openStore(preview(false, true), null)).toBeNull()
  })
})
