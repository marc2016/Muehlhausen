import { type Cameras, type GameObjects, Scale, Scene, Scenes } from 'phaser'

import { mustAsk, openGate } from './account/gate'
import { session, whoPlays } from './account/account'
import { openBuilder } from './avatar/builder'
import { dress } from './avatar/own'
import { fetchServerInfo, serverStatusText } from './server'
import { artZoom } from './title/plan'
import { TitleVillage } from './title/village'

/** The pixel font. Its grid is 8 pixels, so sizes are multiples of 8. */
export const FONT = '"Press Start 2P"'

/** The height of the two lines at the bottom, in pixels of the picture. */
const TEXTS = 38
/** Where the board with the way to start hangs below the upper edge of the sign. */
const BOARD = 112
const DARK = '#2b2b3a'
const LIGHT = '#fff6dc'
/** Where the two chains start in the picture of the logo. */
const CHAINS = [48, 222]

/** The first scene: the logo of the game, its version and the server's state. */
export class TitleScene extends Scene {
  private lines: {
    text: GameObjects.Text
    top: (height: number) => number
    /** It keeps its own colour at night. */
    own: boolean
  }[] = []
  private village!: TitleVillage
  /** Everything in front of the village, with its own camera. */
  private front!: GameObjects.Layer
  private frontCamera!: Cameras.Scene2D.Camera
  private board: GameObjects.Rectangle[] = []
  private logo?: GameObjects.Image
  private chains: GameObjects.TileSprite[] = []

  constructor() {
    super('title')
  }

  preload() {
    this.load.image('logo', 'title/logo.png')
  }

  create() {
    this.cameras.main.setBackgroundColor(0x8fd3e8)
    this.village = new TitleVillage(this)
    this.front = this.add.layer()
    this.frontCamera = this.cameras.add()
    this.cameras.main.ignore(this.front)
    this.frontCamera.ignore(this.village.layer)

    this.lines = []
    this.chains = []
    this.logo = undefined
    if (this.textures.exists('logo')) this.hangLogo()
    else this.write((height) => this.signTop(height) + 50, 'Mühlhausen', 24)
    // A board like those of the sign, so that the text can be read before the houses.
    this.board = [0x3a2118, 0x8a4b20, 0xa8673a].map((colour) =>
      this.add.rectangle(0, 0, 1, 1, colour).setOrigin(0),
    )
    this.front.add(this.board)
    this.write(
      (height) => this.signTop(height) + BOARD + 7,
      matchMedia('(pointer: coarse)').matches
        ? 'Zum Spielen tippen'
        : 'Zum Spielen Enter drücken',
      8,
      LIGHT,
    )
    this.write((height) => height - 34, `Version ${__APP_VERSION__}`, 8)
    const status = this.write(
      (height) => height - 18,
      'Verbinde mit Server ...',
      8,
    )
    const player = whoPlays()
    void Promise.all([fetchServerInfo(), player]).then(([info, state]) => {
      // The scene may have been left while the server was asked.
      if (status.active)
        status.setText(
          state === 'in'
            ? `Angemeldet als ${session.account!.name}`
            : serverStatusText(info),
        )
    })

    this.layout()
    this.scale.on(Scale.Events.RESIZE, this.layout, this)
    this.events.once(Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Scale.Events.RESIZE, this.layout, this)
      this.village.remove()
    })
    let going = false
    const play = async () => {
      if (going) return
      going = true
      const start = () => this.scene.start('map')
      // Whoever has no figure yet builds it first.
      const enter = async (online = true) => {
        if (await dress(online)) openBuilder('Später', start)
        else start()
      }
      // Whoever is not signed in does that first. Without a server nobody has to.
      const state = await player
      if (state === 'offline' || !mustAsk()) void enter(state !== 'offline')
      else openGate(enter, () => (going = false))
    }
    this.input.on('pointerup', play)
    this.input.keyboard?.on('keydown-ENTER', play)
    this.input.keyboard?.on('keydown-SPACE', play)
  }

  override update(_: number, delta: number) {
    this.village.update(delta)
    // On dark grass the texts are light.
    const colour = this.village.night > 0.4 ? LIGHT : DARK
    for (const { text, own } of this.lines)
      if (!own && text.style.color !== colour) text.setColor(colour)
  }

  /** Hangs up the sign. Its chains go on to the top of the screen. */
  private hangLogo() {
    const logo = this.textures.get('logo')
    this.chains = CHAINS.map((x, i) => {
      // The pattern of the chain repeats every four pixels.
      if (!logo.has(`chain${i}`)) logo.add(`chain${i}`, 0, x, 4, 6, 4)
      return this.add.tileSprite(0, 0, 6, 4, 'logo', `chain${i}`).setOrigin(0)
    })
    this.logo = this.add.image(0, 0, 'logo', '__BASE').setOrigin(0)
    this.front.add([...this.chains, this.logo])
  }

  /** The top of the sign, so that it hangs in the middle of the sky if there is room. */
  private signTop(height: number) {
    const { zoom } = this.cameras.main,
      scale = zoom / this.frontCamera.zoom,
      roofs = TitleVillage.roofs(height / scale, TEXTS / scale) * scale
    return Math.max(8, Math.floor((roofs - BOARD - 22) / 2))
  }

  /** Adds a centred line; `top` gives its place for the height of the screen. */
  private write(
    top: (height: number) => number,
    text: string,
    size: number,
    own?: string,
  ) {
    const line = this.add
      .text(0, 0, text, {
        fontFamily: FONT,
        fontSize: size,
        color: own ?? DARK,
      })
      .setOrigin(0.5, 0)
    this.lines.push({ text: line, top, own: !!own })
    this.front.add(line)
    return line
  }

  /** Fits the title to the screen, with a whole number of pixels per pixel. */
  private layout() {
    const zoom = Math.max(
        1,
        Math.floor(Math.min(this.scale.width / 300, this.scale.height / 320)),
      ),
      width = this.scale.width / zoom,
      height = this.scale.height / zoom
    const art = artZoom(this.scale.height, zoom)
    this.cameras.main.setOrigin(0, 0).setZoom(art)
    this.frontCamera
      .setSize(this.scale.width, this.scale.height)
      .setOrigin(0, 0)
      .setZoom(zoom)
    this.village.resize(this.scale.width / art, this.scale.height / art, {
      w: (240 * zoom) / art,
      h: (TEXTS * zoom) / art,
    })
    this.board.forEach((part, i) => {
      const w = 236 - i * 2 - (i > 1 ? 2 : 0),
        h = 22 - i * 2 - (i > 1 ? 2 : 0)
      part
        .setPosition(
          Math.floor((width - w) / 2),
          this.signTop(height) + BOARD + (22 - h) / 2,
        )
        .setSize(w, h)
    })
    if (this.logo) {
      const left = Math.floor((width - this.logo.width) / 2),
        top = this.signTop(height),
        // Whole links, so that they meet the ones in the picture.
        links = Math.ceil(top / 4) * 4
      this.logo.setPosition(left, top)
      this.chains.forEach((chain, i) =>
        chain
          .setPosition(left + CHAINS[i], top - links)
          .setSize(6, links)
          .setVisible(links > 0),
      )
    }
    for (const { text, top } of this.lines)
      text.setPosition(Math.floor(width / 2), Math.floor(top(height)))
  }
}
