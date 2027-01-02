import { AFTERNOON, SUNNY } from '../map/cast'
import { raw } from '../map/art'
import { fetchMap } from '../map/files'
import { GameMap, M, type World } from '../map/map'
import { type Order, type Painted, type Piece, spanOf } from '../map/paint'
import { FAR, farName } from './far'

declare global {
  interface Window {
    /** Takes a finished picture as an address with everything in it. */
    keepPicture(name: string, address: string): Promise<void>
  }
}

/** Paints the whole map from afar for the viewer, see `viewer/pictures.mjs`. */
const files = await fetchMap(),
  all = files.world as World,
  world = { ...all, things: all.things.filter(([kind]) => kind !== 'car') },
  images = files.ground,
  map = new GameMap(world, images, 'sommer'),
  coarse = 16 / FAR.fine,
  span = spanOf(coarse) / M,
  columns = Math.ceil(map.W / FAR.span),
  rows = Math.ceil(map.H / FAR.span),
  [whole, pen] = raw(map.W * FAR.plain, map.H * FAR.plain),
  squares: [u: number, v: number][] = []
for (let v = 0; v < rows; v++)
  for (let u = 0; u < columns; u++) squares.push([u, v])
pen.imageSmoothingQuality = 'high'

const keep = (name: string, canvas: HTMLCanvasElement) =>
  window.keepPicture(name, canvas.toDataURL('image/webp', 0.85))

async function work() {
  const worker = new Worker(
      new URL('../map/paint.worker.ts', import.meta.url),
      { type: 'module' },
    ),
    order: Order = {
      world,
      images,
      dress: {
        season: 'sommer',
        advent: false,
        thaw: false,
        lit: false,
        cast: AFTERNOON,
      },
      stages: new Map(),
      walls: new Map(),
    }
  worker.postMessage(order)
  const paint = (piece: Piece) =>
    new Promise<HTMLCanvasElement>((done, failed) => {
      worker.onerror = ({ message }) => failed(new Error(message))
      worker.onmessage = ({ data }: MessageEvent<Painted>) => {
        const [canvas, g] = raw(data.width, data.width)
        g.putImageData(
          new ImageData(
            new Uint8ClampedArray(data.pixels),
            data.width,
            data.width,
          ),
          0,
          0,
        )
        done(canvas)
      }
      worker.postMessage({ id: 0, piece } satisfies Order)
    })
  for (let next; (next = squares.shift());) {
    const [u, v] = next,
      side = FAR.span * FAR.fine,
      [square, g] = raw(side, side),
      n = FAR.span / span
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const x = map.left + u * FAR.span + i * span,
          y = v * FAR.span + j * span
        if (x >= map.right || y >= map.H) continue
        for (const layer of ['ground', 'shade', 'standing'] as const) {
          g.globalAlpha = layer === 'shade' ? SUNNY : 1
          g.drawImage(
            await paint({
              layer,
              u: x / span,
              v: y / span,
              coarse,
              still: true,
            }),
            i * span * FAR.fine,
            j * span * FAR.fine,
            span * FAR.fine,
            span * FAR.fine,
          )
        }
      }
    await keep(farName(u, v), square)
    const small = FAR.span * FAR.plain
    pen.drawImage(square, u * small, v * small, small, small)
  }
  worker.terminate()
}

await Promise.all(
  Array.from({ length: Math.max(1, navigator.hardwareConcurrency - 1) }, work),
)
await keep('far/whole.webp', whole)
document.body.dataset.done = 'true'
