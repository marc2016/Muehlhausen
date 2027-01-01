import { type Note, type Place, placeText } from './note'

/** What the game showed when a note was begun. */
export interface Shot {
  /** Where the player was or looked. */
  place: Place
  /** The whole screen of the game, without buttons; missing if that failed. */
  image?: HTMLImageElement
  /** Where in the picture that place is, from 0 to 1. Missing inside a house. */
  spot?: Spot
  /** The place in the village that is seen there. */
  at(spot: Spot): Place
}

/** A spot in a picture, from 0 to 1 across and down. */
export interface Spot {
  u: number
  v: number
}

/** The longer side of a kept picture, in pixels. */
const LONG = 1280
/** So many characters a picture may have; the web server takes 1 MB for a note. */
const MOST = 400_000

const blank = (w: number, h: number) => {
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(w)
  canvas.height = Math.round(h)
  return { canvas, g: canvas.getContext('2d')! }
}

/** Draws the picture, with a ring around the spot that is meant. */
export function marked(
  image: HTMLImageElement,
  spot: Spot | undefined,
  long = LONG,
): HTMLCanvasElement {
  const scale = Math.min(1, long / Math.max(image.width, image.height)),
    { canvas, g } = blank(image.width * scale, image.height * scale),
    { width, height } = canvas
  g.imageSmoothingQuality = 'high'
  g.drawImage(image, 0, 0, width, height)
  if (!spot) return canvas
  const radius = Math.min(width, height) * 0.05
  for (const [colour, thick] of [
    ['#ffffff', 0.5],
    ['#d3212d', 0.25],
  ] as const) {
    g.strokeStyle = colour
    g.lineWidth = radius * thick
    g.beginPath()
    g.arc(spot.u * width, spot.v * height, radius, 0, 2 * Math.PI)
    g.stroke()
  }
  return canvas
}

/** The picture to keep with a note, as an address with everything in it. */
export function encoded(image: HTMLImageElement, spot?: Spot): string {
  for (let long = LONG; ; long *= 0.8) {
    const text = marked(image, spot, long).toDataURL('image/jpeg', 0.85)
    if (text.length <= MOST || long < 300) return text
  }
}

/** Breaks a text into lines that are no wider than this. */
export function lines(
  text: string,
  width: number,
  measure: (text: string) => number,
): string[] {
  return text.split('\n').flatMap((part) => {
    const broken: string[] = []
    let line = ''
    for (const word of part.split(' ')) {
      const longer = line ? `${line} ${word}` : word
      if (line && measure(longer) > width) {
        broken.push(line)
        line = word
      } else line = longer
    }
    return [...broken, line]
  })
}

/**
 * The pictures of the notes as files. Each has the text of its note below it, because
 * many apps take only the pictures of what is shared with them. The numbers are those
 * of `notesText`.
 */
export async function filesOf(notes: Note[]): Promise<File[]> {
  const files: File[] = []
  for (const [i, note] of notes.entries()) {
    if (!note.picture) continue
    const image = new Image()
    image.src = note.picture
    try {
      await image.decode()
    } catch {
      continue
    }
    const canvas = captioned(image, `${i + 1}. ${note.text}`, placeText(note)),
      blob = await new Promise<Blob | null>((done) =>
        canvas.toBlob(done, 'image/jpeg', 0.85),
      )
    if (blob)
      files.push(new File([blob], `notiz-${i + 1}.jpg`, { type: blob.type }))
  }
  return files
}

function captioned(image: HTMLImageElement, text: string, where: string) {
  const width = Math.max(image.width, 480),
    font = 22,
    gap = 16,
    { g: ruler } = blank(1, 1)
  ruler.font = `${font}px system-ui, sans-serif`
  const words = [...lines(text, width - 2 * gap, measure), '']
  words.push(...lines(where, width - 2 * gap, measure))
  function measure(part: string) {
    return ruler.measureText(part).width
  }
  const { canvas, g } = blank(
    width,
    image.height + words.length * font * 1.35 + 2 * gap,
  )
  g.fillStyle = '#fff6dc'
  g.fillRect(0, 0, canvas.width, canvas.height)
  g.drawImage(image, (width - image.width) / 2, 0)
  g.fillStyle = '#4a2410'
  g.font = ruler.font
  words.forEach((line, i) =>
    g.fillText(line, gap, image.height + gap + font + i * font * 1.35),
  )
  return canvas
}

/** Can files be handed to another app here? */
export const shares = (files: File[]): boolean =>
  !!navigator.canShare?.({ files })

/**
 * Hands the pictures with the text to another app, or saves the pictures where that is
 * not possible. Tells what happened, or null if the user changed their mind.
 */
export async function pass(
  files: File[],
  text: string,
): Promise<'shared' | 'saved' | null> {
  if (shares(files))
    try {
      await navigator.share({ files, text })
      return 'shared'
    } catch (error) {
      if ((error as Error).name === 'AbortError') return null
    }
  for (const file of files) {
    const link = document.createElement('a'),
      address = URL.createObjectURL(file)
    link.href = address
    link.download = file.name
    link.click()
    setTimeout(() => URL.revokeObjectURL(address), 60_000)
  }
  return 'saved'
}
