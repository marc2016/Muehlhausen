import '@fontsource/press-start-2p'
import './icons.css'
import './style.css'

import { AUTO, Game, Scale } from 'phaser'

import { listenForErrors } from './debug/errors'
import { DiveScene } from './DiveScene'
import { HouseScene } from './HouseScene'
import { VillageClock } from './map/calendar'
import { fetchMap } from './map/files'
import { prepare, standBy as paintSoon } from './map/painter'
import { MapScene } from './MapScene'
import { gameSize, pixelRatio } from './screen'
import { sound } from './sound/sound'
import { FONT, TitleScene } from './TitleScene'
import { TrackScene } from './TrackScene'
import { standBy as bakeSoon } from './vehicles/ahead'

listenForErrors()
paintSoon()
// If it fails, the map tries again.
fetchMap().then(
  ({ still, ground }) => {
    const { season, advent, thaw } = new VillageClock(location.search).moment()
    prepare(still, ground, { season, advent, thaw, lit: false })
  },
  () => {},
)
bakeSoon()

// Phaser draws text once, so the font has to be there before the first scene.
// If it cannot be loaded, the game starts with the browser's own font.
await document.fonts.load(`8px ${FONT}`, 'Mü').catch(() => [])

const box = document.getElementById('game')!,
  size = () => gameSize(box, pixelRatio())

const game = new Game({
  type: AUTO,
  parent: 'game',
  pixelArt: true,
  // The game makes its sounds itself, see the folder sound.
  audio: { noAudio: true },
  scale: { mode: Scale.NONE, ...size() },
  // Otherwise each of the first 120 frames after the start, and all without the focus,
  // would count as 1/60 of a second at most, and slow devices would play in slow motion.
  fps: { smoothStep: false },
  scene: [TitleScene, MapScene, HouseScene, DiveScene, TrackScene],
})

sound.listen()

const fit = () => {
  const { width, height, zoom } = size(),
    { scale } = game
  if (width === scale.width && height === scale.height && zoom === scale.zoom)
    return
  scale.resize(width, height)
  // Last, because only this gives the canvas its new size on the page.
  scale.setZoom(zoom)
}
addEventListener('resize', fit)
// Some phones tell the new size only after the event.
new ResizeObserver(fit).observe(box)
