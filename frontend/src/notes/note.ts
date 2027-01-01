/** Where something is, and how the player stands there. */
export interface Place {
  /** Metres from the left and from the top of the map, as in world.json. */
  x: number
  y: number
  street: string
  /** Empty if the place is not the one where the player stands. */
  facing: string
}

/** What an admin found missing or wrong, and where. */
export interface Note extends Place {
  id: string
  text: string
  /** When it was begun, in ISO format. */
  at: string
  version: string
  /** The address of a picture of the place, which may hold the whole picture. */
  picture?: string | null
}

/** What the player looks at, by the side the character shows; north is up. */
export const FACING = ['Süden', 'Westen', 'Osten', 'Norden'] as const

/** A new id. `crypto.randomUUID` is missing on pages without TLS. */
export const newId = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('')

export function placeText({ street, x, y, facing }: Place): string {
  const at = `${street}, x ${Math.round(x)} m, y ${Math.round(y)} m`
  return facing ? `${at}, Blick nach ${facing}` : at
}

/** All notes as text to paste into a chat. */
export function notesText(notes: Note[]): string {
  const lines = notes.map((note, i) => {
    const at = new Date(note.at).toLocaleString('de-DE', {
      dateStyle: 'medium',
      timeStyle: 'short',
    })
    return `${i + 1}. ${note.text}\n   (${placeText(note)}, ${at}, Version ${note.version})`
  })
  return ['Notizen aus Mühlhausen', ...lines].join('\n\n')
}
