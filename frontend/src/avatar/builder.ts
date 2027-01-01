import { type Canvas, person, shorter } from '../map/art'
import { onPhone } from '../phone/case'
import { sheet } from '../sheet'
import {
  ALL,
  type Avatar,
  lookFrom,
  type Part,
  PARTS,
  randomAvatar,
  USUAL,
} from './avatar'
import { own, saveAvatar } from './own'

const TABS: [title: string, icon: string, parts: Part[]][] = [
  [
    'Gesicht',
    'face',
    ['age', 'skin', 'beard', 'beardColour', 'glasses', 'eyes', 'mark'],
  ],
  ['Haare', 'hair', ['cut', 'hair']],
  ['Kleidung', 'shirt', ['top', 'shirt', 'bottom', 'pants', 'shoes']],
  ['Extras', 'hat', ['hat', 'hatColour', 'ears', 'scarf']],
]

const HTML = `
  <h2>Deine Figur</h2>
  <div class="avatar-stage">
    <button type="button" class="avatar-left" aria-label="Nach links drehen" data-icon="left"></button>
    <canvas role="img" aria-label="Deine Figur"></canvas>
    <button type="button" class="avatar-right" aria-label="Nach rechts drehen" data-icon="right"></button>
  </div>
  <div class="avatar-tabs" role="group" aria-label="Was möchtest du ändern?"></div>
  <div class="avatar-parts"></div>
  <div class="avatar-end">
    <p class="notes-state" role="status"></p>
    <div class="notes-row">
      <button type="button" class="avatar-done" data-icon="check">Fertig</button>
      <button type="button" class="avatar-random" data-icon="dice">Zufall</button>
      <button type="button" class="notes-close" data-icon="back"></button>
    </div>
  </div>`

/** The room for a figure with a hat, in units, and what the pictures show of it. */
const ROOM = { w: 17, h: 30 },
  CROPS = {
    all: [0, 0, 17, 30],
    head: [0, 0, 17, 17],
    beard: [0, 5, 17, 17],
    body: [0, 12, 17, 18],
  } as const
/** The sides one after another when the figure turns to its left. */
const TURN = [0, 2, 3, 1]

/** Draws a part of the figure, its feet at the lower edge of the room. */
function show(
  canvas: HTMLCanvasElement,
  figure: Canvas,
  [x, y, w, h]: readonly number[] = [0, 0, ROOM.w, ROOM.h],
) {
  canvas.width = w * 2
  canvas.height = h * 2
  canvas
    .getContext('2d')!
    .drawImage(
      figure,
      ROOM.w - figure.width / 2 - x * 2,
      ROOM.h * 2 - figure.height - y * 2,
    )
}

let leave = () => {}
export const closeBuilder = () => leave()

/**
 * Lets the player build their figure, in the game on the phone. Before the game there is
 * no phone: then `before` has what the button says that leaves the figure as it is, and
 * what comes after it in either case.
 */
export function openBuilder(before?: { later: string; closed(): void }) {
  closeBuilder()
  const close = () => leave()
  const { panel, say, find } = sheet('Deine Figur', HTML, close),
    stage = find<HTMLCanvasElement>('canvas'),
    tabs = find('.avatar-tabs'),
    parts = find('.avatar-parts'),
    done = find<HTMLButtonElement>('.avatar-done')
  let avatar: Avatar = { ...(own.avatar ?? USUAL) },
    side = 0
  /** Brings what is on the page in line with the avatar. */
  let updates: (() => void)[] = []
  const update = () => {
    show(stage, person(lookFrom(avatar), TURN[side], 0))
    for (const one of updates) one()
  }

  const choice = (part: Part, n: number) => {
    const { list, kind } = PARTS[part],
      button = document.createElement('button')
    button.type = 'button'
    button.title = list[n][0]
    button.setAttribute('aria-label', list[n][0])
    button.onclick = () => {
      avatar[part] = n
      update()
    }
    updates.push(() =>
      button.setAttribute('aria-pressed', String(avatar[part] === n)),
    )
    if (kind === 'colour') {
      const colour = list[n][1]
      button.className = 'avatar-colour'
      if (colour) button.style.background = colour
      // Without a colour of its own the beard has that of the hair.
      else if (part === 'beardColour')
        updates.push(
          () => (button.style.background = PARTS.hair.list[avatar.hair][1]),
        )
      else button.classList.add('avatar-none')
    } else {
      const canvas = document.createElement('canvas'),
        { show: shown } = PARTS[part],
        crop = CROPS[shown]
      button.className = 'avatar-style'
      button.append(canvas)
      updates.push(() => {
        const tried = { ...avatar, [part]: n }
        // Otherwise the hat would hide what the hair is like.
        if (part === 'cut') tried.hat = 0
        // And the scarf what is on the chest.
        if (part === 'top') tried.scarf = 0
        const look = lookFrom(tried),
          [x, y, w, h] = crop,
          // The head of a child is lower.
          low = shown === 'all' ? 0 : Math.min(shorter(look), ROOM.h - y - h)
        show(canvas, person(look, 0, 0), [x, y + low, w, h])
      })
    }
    return button
  }

  const turnTo = (tab: number) => {
    updates = []
    for (const [i, button] of [...tabs.children].entries())
      button.setAttribute('aria-pressed', String(i === tab))
    parts.replaceChildren(
      ...TABS[tab][2].map((part) => {
        const group = document.createElement('div'),
          title = document.createElement('strong'),
          row = document.createElement('div')
        group.setAttribute('role', 'group')
        group.setAttribute('aria-label', PARTS[part].title)
        title.textContent = PARTS[part].title
        row.className = 'avatar-choices'
        row.append(...PARTS[part].list.map((_, n) => choice(part, n)))
        group.append(title, row)
        if (part === 'hatColour')
          updates.push(() => (group.hidden = !avatar.hat))
        if (part === 'beardColour')
          updates.push(() => (group.hidden = !avatar.beard || avatar.age === 1))
        // Children have no beard.
        if (part === 'beard')
          updates.push(() => (group.hidden = avatar.age === 1))
        return group
      }),
    )
    parts.scrollTop = 0
    update()
  }

  tabs.append(
    ...TABS.map(([title, icon], i) => {
      const button = document.createElement('button')
      button.type = 'button'
      button.dataset.icon = icon
      button.textContent = title
      button.onclick = () => turnTo(i)
      return button
    }),
  )
  const turn = (by: number) => {
    side = (side + by + TURN.length) % TURN.length
    update()
  }
  find('.avatar-left').onclick = () => turn(1)
  find('.avatar-right').onclick = () => turn(-1)
  stage.onclick = () => turn(1)
  find('.avatar-random').onclick = () => {
    avatar = randomAvatar(avatar.age)
    side = 0
    update()
  }
  done.onclick = async () => {
    done.disabled = true
    say('Einen Moment ...')
    try {
      await saveAvatar(avatar)
      // Meanwhile it may have been closed.
      if (panel.isConnected) close()
    } catch (error) {
      say((error as Error).message)
      done.disabled = false
    }
  }
  panel.classList.add('avatar')
  turnTo(0)
  const cancel = find('.notes-close')
  if (!before) {
    cancel.remove()
    leave = onPhone('Figur', panel)
    return
  }
  cancel.textContent = before.later
  leave = () => {
    leave = () => {}
    panel.remove()
    before.closed()
  }
  document.body.append(panel)
  done.focus({ preventScroll: true })
}

if (TABS.flatMap(([, , parts]) => parts).length !== ALL.length)
  throw new Error('Every part needs its place in the builder')
