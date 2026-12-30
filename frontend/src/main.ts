import '@fontsource/press-start-2p'
import './style.css'

import { AUTO, Game, Scale } from 'phaser'

import { FONT, TitleScene } from './TitleScene'

// Phaser draws text once, so the font has to be there before the first scene.
// If it cannot be loaded, the game starts with the browser's own font.
await document.fonts.load(`8px ${FONT}`, 'Mü').catch(() => [])

new Game({
  type: AUTO,
  parent: 'game',
  // Fits Full HD exactly four times.
  width: 480,
  height: 270,
  pixelArt: true,
  scale: { mode: Scale.FIT, autoCenter: Scale.CENTER_BOTH },
  scene: TitleScene,
})
