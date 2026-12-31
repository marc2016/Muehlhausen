import type { Note } from './note'

/** A place to keep notes. */
export interface NoteStore {
  /** Can Claude read them there, or do they have to be copied? */
  shared: boolean
  list(): Promise<Note[]>
  save(note: Note): Promise<void>
  remove(id: string): Promise<void>
}

/** The server does not accept the admin code. */
export class Refused extends Error {}

/** The part of an artifact's runtime that is used here. */
export interface Claude {
  use(name: 'db'): Promise<Database | null>
  use(
    name: 'user',
  ): Promise<{ canEdit(): boolean | null | Promise<boolean | null> } | null>
}
interface Database {
  collection(path: string): {
    get(): Promise<{ docs: { data(): unknown }[] }>
    doc(id: string): {
      set(data: object): Promise<void>
      delete(): Promise<void>
    }
  }
}

const CODE = 'muehlhausen-admin-code'
const NOTES = 'muehlhausen-notes'
const PATIENCE = 10_000

/** The browser's storage, which may be missing, full or forbidden. */
export const memory = {
  get(key: string): string | null {
    try {
      return localStorage.getItem(key)
    } catch {
      return null
    }
  },
  set(key: string, value: string): boolean {
    try {
      localStorage.setItem(key, value)
      return true
    } catch {
      return false
    }
  },
}

const oldestFirst = (notes: Note[]) =>
  notes.sort((a, b) => a.at.localeCompare(b.at))

/** Gives up on what does not answer. */
function inTime<T>(work: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout>
  const late = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('No answer')), PATIENCE)
  })
  return Promise.race([work, late]).finally(() => clearTimeout(timer))
}

export function serverStore(code: string): NoteStore {
  const ask = async (method: string, id = '', note?: Note) => {
    // Other characters cannot be sent, and the server allows no such code.
    if (!/^[!-~]+$/.test(code)) throw new Refused()
    const response = await fetch(`/api/notes${id && `/${id}`}`, {
      method,
      headers: { 'Admin-Code': code, 'Content-Type': 'application/json' },
      body: note && JSON.stringify(note),
      signal: AbortSignal.timeout(PATIENCE),
    })
    if (response.status === 403) throw new Refused()
    if (!response.ok) throw new Error(`Status ${response.status}`)
    return response
  }
  return {
    shared: true,
    list: async () => (await ask('GET')).json() as Promise<Note[]>,
    save: async (note) => void (await ask('PUT', note.id, note)),
    remove: async (id) => void (await ask('DELETE', id)),
  }
}

/** Keeps notes in the database of the artifact the game runs in. */
export function artifactStore(db: Database): NoteStore {
  const notes = db.collection('notes')
  return {
    shared: true,
    list: async () =>
      oldestFirst(
        (await inTime(notes.get())).docs.map((doc) => doc.data() as Note),
      ),
    save: (note) => inTime(notes.doc(note.id).set({ ...note })),
    remove: (id) => inTime(notes.doc(id).delete()),
  }
}

/** Keeps notes in this browser only. */
export function deviceStore(): NoteStore {
  const read = () => JSON.parse(memory.get(NOTES) ?? '[]') as Note[]
  const write = (notes: Note[]) => {
    if (!memory.set(NOTES, JSON.stringify(notes))) throw new Error('No storage')
  }
  return {
    shared: false,
    list: async () => oldestFirst(read()),
    save: async (note) =>
      write([...read().filter(({ id }) => id !== note.id), note]),
    remove: async (id) => write(read().filter((note) => note.id !== id)),
  }
}

/** Remembers the code if the server accepts it; otherwise throws. */
export async function signIn(code: string): Promise<NoteStore> {
  const store = serverStore(code)
  await store.list()
  memory.set(CODE, code)
  return store
}

/**
 * Finds the place for the notes of whoever plays. Gives 'locked' when the admin
 * code is still to be entered, and null to players who are no admins.
 */
export async function openStore(
  claude: Claude | undefined,
  hash: string,
): Promise<NoteStore | 'locked' | null> {
  if (claude) {
    try {
      const user = await inTime(claude.use('user'))
      if (user && (await inTime(Promise.resolve(user.canEdit()))) === false)
        return null
      const db = await inTime(claude.use('db'))
      if (db) return artifactStore(db)
    } catch {
      // Without the database, notes can still be copied.
    }
    return deviceStore()
  }
  const code = memory.get(CODE)
  if (code) {
    const store = serverStore(code)
    try {
      await store.list()
      return store
    } catch (error) {
      // The code was right before, so a server that is away changes nothing.
      if (!(error instanceof Refused)) return store
    }
  }
  return hash === '#admin' ? 'locked' : null
}
