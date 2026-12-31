import { hash } from '../map/art'

/** The sky is drawn in pixels of this size. */
const GRAIN = 3
const SKY = ['#111a44', '#182358', '#22306c', '#2f3f80', '#465293', '#6a669e']
/** The seven stars of the Big Dipper and how they are joined. */
const DIPPER = [
  [0, 8],
  [12, 4],
  [22, 9],
  [33, 14],
  [36, 26],
  [53, 26],
  [56, 12],
]
const JOINED = [0, 1, 2, 3, 4, 5, 6, 3]
/** Seconds that a shooting star is seen. */
const FALLS = 1.1

interface Falling {
  x: number
  y: number
  age: number
}

/** A look up into the night sky, over the whole screen. Returns a function that ends it. */
export function showStars(random: () => number = Math.random): () => void {
  const panel = document.createElement('div')
  panel.className = 'stars'
  panel.setAttribute('role', 'dialog')
  panel.setAttribute('aria-label', 'Sternenhimmel')
  panel.innerHTML = `<canvas aria-hidden="true"></canvas>
    <p role="status">Siehst du den Großen Wagen?</p>
    <button type="button" data-icon="back" data-key="Esc">Zurück</button>`
  const canvas = panel.querySelector('canvas')!,
    g = canvas.getContext('2d')!,
    text = panel.querySelector('p')!,
    back = panel.querySelector('button')!,
    sky = document.createElement('canvas')
  let next = 0,
    last = performance.now(),
    wait = 2,
    count = 0,
    falling: Falling | null = null

  const paint = () => {
    const w = (sky.width = canvas.width = Math.ceil(panel.clientWidth / GRAIN)),
      h = (sky.height = canvas.height = Math.ceil(panel.clientHeight / GRAIN)),
      q = sky.getContext('2d')!,
      dot = (x: number, y: number, a: number, b: number, c: string) => {
        q.fillStyle = c
        q.fillRect(Math.round(x), Math.round(y), a, b)
      }
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const t = (y / h) * 5.4 + (hash(x, y) - 0.5) * 0.55
        dot(x, y, 1, 1, SKY[Math.max(0, Math.min(5, Math.floor(t)))])
      }
    const many = (w * h) / 60
    // The Milky Way.
    q.globalAlpha = 0.45
    for (let i = 0; i < many * 2; i++) {
      const u = hash(i, 1),
        aside = (hash(i, 2) + hash(i, 3) + hash(i, 4)) / 3 - 0.5
      dot(
        u * w,
        h * (0.6 - u * 0.5 + aside * 0.6),
        1,
        1,
        i % 3 ? '#8f98d8' : '#d8c8f0',
      )
    }
    for (let i = 0; i < many; i++) {
      const x = hash(i, 7) * w,
        y = hash(i, 8) * h * 0.85
      q.globalAlpha = 0.4 + 0.6 * hash(i, 9)
      dot(x, y, 1, 1, i % 4 ? '#ffffff' : '#ffe8b0')
      if (i % 24) continue
      dot(x - 1, y, 3, 1, '#cfd6ff')
      dot(x, y - 1, 1, 3, '#cfd6ff')
    }
    const left = (w - 58) / 2,
      top = Math.max(24, h * 0.3),
      at = DIPPER.map(([x, y]) => [left + x, top + y])
    q.globalAlpha = 0.35
    JOINED.slice(1).forEach((to, i) => {
      const [a, b] = [at[JOINED[i]], at[to]],
        n = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]))
      for (let k = 0; k < n; k++)
        dot(
          a[0] + ((b[0] - a[0]) * k) / n,
          a[1] + ((b[1] - a[1]) * k) / n,
          1,
          1,
          '#ffe88a',
        )
    })
    q.globalAlpha = 1
    for (const [x, y] of at) {
      dot(x - 1, y, 3, 1, '#fff6c8')
      dot(x, y - 1, 1, 3, '#fff6c8')
    }
    // The tops of the trees around the meadow.
    for (let x = 0; x < w; x++)
      dot(
        x,
        h -
          9 -
          Math.sin(x / 19) * 3 -
          Math.abs(Math.sin(x / 5.2)) * 4 -
          hash(x, 5) * 2,
        1,
        30,
        '#141c30',
      )
  }

  const draw = (now: number) => {
    next = requestAnimationFrame(draw)
    const seconds = Math.min(0.1, (now - last) / 1000)
    last = now
    if (!falling && (wait -= seconds) <= 0) {
      falling = {
        x: canvas.width * (0.35 + 0.6 * random()),
        y: canvas.height * 0.4 * random(),
        age: 0,
      }
      wait = 4 + random() * 9
      count++
      text.textContent =
        count === 1
          ? 'Eine Sternschnuppe! Wünsch dir was.'
          : `${count} Sternschnuppen gesehen`
    }
    g.drawImage(sky, 0, 0)
    if (!falling) return
    falling.age += seconds
    const part = falling.age / FALLS
    for (let i = 0; i < 40; i++) {
      const along = part * 70 - i * 0.8
      if (along < 0) break
      g.globalAlpha = Math.max(0, (1 - i / 40) * Math.min(1, 3 - part * 3))
      g.fillStyle = i < 5 ? '#ffffff' : '#ffe8a0'
      g.fillRect(
        Math.round(falling.x - along),
        Math.round(falling.y + along * 0.5),
        i < 3 ? 2 : 1,
        i < 3 ? 2 : 1,
      )
    }
    g.globalAlpha = 1
    if (part >= 1) falling = null
  }

  const close = () => {
      cancelAnimationFrame(next)
      removeEventListener('resize', paint)
      removeEventListener('keydown', onKey, true)
      panel.remove()
    },
    onKey = (event: KeyboardEvent) => {
      event.stopImmediatePropagation()
      if (['Escape', 'e', 'E', ' ', 'Enter'].includes(event.key)) {
        event.preventDefault()
        close()
      }
    }
  // Neither keys nor touches are for the game behind the sky.
  for (const type of ['mousedown', 'pointerdown', 'touchstart'])
    panel.addEventListener(type, (event) => event.stopPropagation())
  addEventListener('keydown', onKey, true)
  addEventListener('resize', paint)
  back.onclick = close
  document.body.append(panel)
  paint()
  next = requestAnimationFrame(draw)
  return close
}
