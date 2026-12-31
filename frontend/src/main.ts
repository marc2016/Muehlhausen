import '@fontsource/press-start-2p'
import './style.css'

import { AUTO, Game, Scale } from 'phaser'

import { listenForErrors } from './debug/errors'
import { HouseScene } from './HouseScene'
import { MapScene } from './MapScene'
import { sound } from './sound/sound'
import { FONT, TitleScene } from './TitleScene'

listenForErrors()

// Phaser draws text once, so the font has to be there before the first scene.
// If it cannot be loaded, the game starts with the browser's own font.
await document.fonts.load(`8px ${FONT}`, 'Mü').catch(() => [])

/** The game has one pixel for every pixel of the screen, so that none is blurred. */
const size = () => ({
  width: Math.round(innerWidth * devicePixelRatio),
  height: Math.round(innerHeight * devicePixelRatio),
  zoom: 1 / devicePixelRatio,
})

const game = new Game({
  type: AUTO,
  parent: 'game',
  pixelArt: true,
  // The game makes its sounds itself, see the folder sound.
  audio: { noAudio: true },
  scale: { mode: Scale.NONE, ...size() },
  scene: [TitleScene, MapScene, HouseScene],
})

sound.listen()

addEventListener('resize', () => {
  const { width, height, zoom } = size()
  game.scale.resize(width, height)
  // Last, because only this gives the canvas its new size on the page.
  game.scale.setZoom(zoom)
})
