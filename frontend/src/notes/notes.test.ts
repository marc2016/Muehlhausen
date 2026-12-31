import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { newId, type Note, notesText } from './note'
import { type Claude, openStore, Refused, signIn } from './stores'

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

  it('has ids the server accepts', () => {
    expect(newId()).toMatch(/^[0-9a-f]{32}$/)
    expect(newId()).not.toBe(newId())
  })
})

describe('with the server', () => {
  it('offers nothing to players', async () => {
    const fetch = answer(200)
    expect(await openStore(undefined, '')).toBeNull()
    expect(fetch).not.toHaveBeenCalled()
  })

  it('asks for the code at #admin and remembers the right one', async () => {
    expect(await openStore(undefined, '#admin')).toBe('locked')
    const fetch = answer(200, [early])
    await signIn('a-long-secret')
    const store = await openStore(undefined, '')
    if (!store || store === 'locked') throw new Error('Not open')
    expect(await store.list()).toEqual([early])
    await store.save(late)
    const [url, init] = fetch.mock.lastCall!
    expect(url).toBe('/api/notes/a')
    expect(init).toMatchObject({
      method: 'PUT',
      headers: { 'Admin-Code': 'a-long-secret' },
    })
  })

  it('does not remember a wrong code', async () => {
    answer(403)
    await expect(signIn('wrong')).rejects.toBeInstanceOf(Refused)
    await expect(signIn('Mühle')).rejects.toBeInstanceOf(Refused)
    expect(kept.size).toBe(0)
  })

  it('stays open for an admin while the server is away', async () => {
    answer(200)
    await signIn('a-long-secret')
    answer(502)
    const store = await openStore(undefined, '')
    if (!store || store === 'locked') throw new Error('Not open')
    await expect(store.save(early)).rejects.toThrow('502')
    answer(403)
    expect(await openStore(undefined, '')).toBeNull()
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
    const store = await openStore(preview(true, db), '')
    if (!store || store === 'locked') throw new Error('Not open')
    expect(store.shared).toBe(db)
    await store.save(late)
    await store.save(early)
    await store.save(early)
    expect(await store.list()).toEqual([early, late])
    await store.remove('b')
    expect(await store.list()).toEqual([late])
  })

  it('offers nothing to visitors', async () => {
    expect(await openStore(preview(false, true), '')).toBeNull()
  })
})
