import { type GameObjects, Scale, Scene, Scenes } from 'phaser'

import { mustAsk, openGate } from './account/gate'
import { session, whoPlays } from './account/account'
import { openBuilder } from './avatar/builder'
import { dress } from './avatar/own'
import { fetchServerInfo, serverStatusText } from './server'

/** The pixel font. Its grid is 8 pixels, so sizes are multiples of 8. */
export const FONT = '"Press Start 2P"'

/** The height of the meadow at the bottom, in pixels of the picture. */
const MEADOW = 70
/** Where the two chains start in the picture of the logo. */
const CHAINS = [48, 222]

/** The first scene: the logo of the game, its version and the server's state. */
export class TitleScene extends Scene {
  private lines: { text: GameObjects.Text; top: (height: number) => number }[] =
    []
  private meadow!: GameObjects.Rectangle
  private edge!: GameObjects.Rectangle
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
    this.meadow = this.add.rectangle(0, 0, 1, MEADOW, 0x6aa84f).setOrigin(0)
    this.edge = this.add.rectangle(0, 0, 1, 4, 0x4e8a3a).setOrigin(0)

    this.lines = []
    this.chains = []
    this.logo = undefined
    if (this.textures.exists('logo')) this.hangLogo()
    else this.write((height) => this.signTop(height) + 50, 'Mühlhausen', 24)
    this.write(
      (height) => this.signTop(height) + 132,
      matchMedia('(pointer: coarse)').matches
        ? 'Zum Spielen tippen'
        : 'Zum Spielen Enter drücken',
      8,
    )
    this.write((height) => height - 48, `Version ${__APP_VERSION__}`, 8)
    const status = this.write(
      (height) => height - 28,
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
    this.events.once(Scenes.Events.SHUTDOWN, () =>
      this.scale.off(Scale.Events.RESIZE, this.layout, this),
    )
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

  /** Hangs up the sign. Its chains go on to the top of the screen. */
  private hangLogo() {
    const logo = this.textures.get('logo')
    this.chains = CHAINS.map((x, i) => {
      // The pattern of the chain repeats every four pixels.
      if (!logo.has(`chain${i}`)) logo.add(`chain${i}`, 0, x, 4, 6, 4)
      return this.add.tileSprite(0, 0, 6, 4, 'logo', `chain${i}`).setOrigin(0)
    })
    this.logo = this.add.image(0, 0, 'logo', '__BASE').setOrigin(0)
  }

  /** The top of the sign, so that it and the line below it are centred in the sky. */
  private signTop(height: number) {
    return Math.max(0, Math.floor((height - MEADOW - 140) / 2))
  }

  /** Adds a centred line; `top` gives its place for the height of the screen. */
  private write(top: (height: number) => number, text: string, size: number) {
    const line = this.add
      .text(0, 0, text, {
        fontFamily: FONT,
        fontSize: size,
        color: '#2b2b3a',
      })
      .setOrigin(0.5, 0)
    this.lines.push({ text: line, top })
    return line
  }

  /** Fits the title to the screen, with a whole number of pixels per pixel. */
  private layout() {
    const zoom = Math.max(
        1,
        Math.floor(Math.min(this.scale.width / 300, this.scale.height / 240)),
      ),
      width = this.scale.width / zoom,
      height = this.scale.height / zoom
    this.cameras.main.setOrigin(0, 0).setZoom(zoom)
    this.meadow.setPosition(0, height - MEADOW).setSize(width, MEADOW)
    this.edge.setPosition(0, height - MEADOW).setSize(width, 4)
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
