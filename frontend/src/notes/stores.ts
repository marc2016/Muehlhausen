import type { Account } from '../account/account'
import type { Note } from './note'

/** A place to keep notes. */
export interface NoteStore {
  /** Can Claude read them there, or do they have to be copied? */
  shared: boolean
  list(): Promise<Note[]>
  save(note: Note): Promise<void>
  remove(id: string): Promise<void>
}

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

/** Keeps notes on the server, which knows from the session that an admin asks. */
export function serverStore(): NoteStore {
  const ask = async (method: string, id = '', note?: Note) => {
    const response = await fetch(`/api/notes${id && `/${id}`}`, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: note && JSON.stringify(note),
      signal: AbortSignal.timeout(PATIENCE),
    })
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
    save: async (note) => {
      const others = read().filter(({ id }) => id !== note.id)
      try {
        write([...others, note])
      } catch {
        // There is little room; the words matter more than the picture.
        write([...others, { ...note, picture: null }])
      }
    },
    remove: async (id) => write(read().filter((note) => note.id !== id)),
  }
}

/** Finds the place for the notes of whoever plays. Gives null to players who are no admins. */
export async function openStore(
  claude: Claude | undefined,
  account: Account | null,
): Promise<NoteStore | null> {
  if (!claude) return account?.role === 'admin' ? serverStore() : null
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
