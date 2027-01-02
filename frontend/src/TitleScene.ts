import {
  type Cameras,
  type GameObjects,
  Scale,
  Scene,
  Scenes,
  type Tweens,
} from 'phaser'

import { mustAsk, openGate } from './account/gate'
import { isReminded, session, whoPlays } from './account/account'
import { openBuilder } from './avatar/builder'
import { dress } from './avatar/own'
import { onTrial } from './debug/trial'
import { fetchServerInfo, serverStatusText } from './server'
import { pixelRatio, safeArea } from './screen'
import { sound } from './sound/sound'
import { MusicButton } from './title/music'
import { artZoom, placeGate } from './title/plan'
import { TitleVillage } from './title/village'

/** The pixel font. Its grid is 8 pixels, so sizes are multiples of 8. */
export const FONT = '"Press Start 2P"'

/** The height of the two lines at the bottom, in pixels of the picture. */
const TEXTS = 38
/** Where the board with the way to start hangs below the upper edge of the sign. */
const BOARD = 112
/** The height of the sign in its picture, and how many milliseconds it slides. */
const SIGN = 116
const SLIDE = 450
/** The music is so loud here, compared with the map. */
const QUIET = 0.5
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
  private music!: MusicButton
  /** Everything in front of the village, with its own camera. */
  private front!: GameObjects.Layer
  private frontCamera!: Cameras.Scene2D.Camera
  private board: GameObjects.Rectangle[] = []
  private logo?: GameObjects.Image
  private chains: GameObjects.TileSprite[] = []
  /** The window for signing in, while it is open. */
  private gate?: HTMLElement
  /** From here on the window covers the texts at the bottom, in pixels of the picture. */
  private covered = Infinity
  /** What the notch and the home indicator take, in pixels of the title. */
  private free = { top: 0, bottom: 0 }
  /** Where the sign is while it is not in its place, in pixels of the picture. */
  private slid?: number
  private slide?: Tweens.Tween

  constructor() {
    super('title')
  }

  preload() {
    this.load.image('logo', 'title/logo.png')
  }

  create() {
    this.cameras.main.setBackgroundColor(0x8fd3e8)
    this.village = new TitleVillage(this)
    const { clock } = this.village
    sound.play(() => clock.moment(), QUIET)
    this.music = new MusicButton(sound)
    this.front = this.add.layer()
    this.frontCamera = this.cameras.add()
    this.cameras.main.ignore(this.front)
    this.frontCamera.ignore(this.village.layer)

    this.lines = []
    this.gate = undefined
    this.slid = undefined
    this.chains = []
    this.logo = undefined
    this.covered = Infinity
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
    this.write(
      (height) => height - this.free.bottom - 34,
      `Version ${__APP_VERSION__}`,
      8,
    )
    const status = this.write(
      (height) => height - this.free.bottom - 18,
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
      this.music.remove()
    })
    let going = false
    const play = async () => {
      if (going) return
      going = true
      const start = () => this.scene.start('map')
      // Whoever has no figure yet builds it first.
      const enter = async (online = true) => {
        if (await dress(online)) {
          // The builder is narrower than the sign on large screens and covers
          // the texts in part on small ones.
          this.front.setVisible(false)
          openBuilder({ later: 'Später', closed: start })
        } else start()
      }
      // Whoever is not signed in does that first. Without a server nobody has to.
      const state = await player
      if (state === 'offline' || !mustAsk()) void enter(state !== 'offline')
      else {
        this.follow(
          openGate(enter, () => {
            going = false
            this.follow()
          }),
        )
      }
    }
    this.input.on('pointerup', play)
    // Nobody has to tap while the game measures itself.
    if (onTrial()) void play()
    // Sent back from the game: the form says why.
    if (isReminded())
      void player.then((state) => {
        if (state === 'out') void play()
      })
    this.input.keyboard?.on('keydown-ENTER', play)
    this.input.keyboard?.on('keydown-SPACE', play)
  }

  override update(_: number, delta: number) {
    this.village.update(delta)
    this.music.update()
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

  /** Makes room for the window and keeps it below the sign; without one, all is as before. */
  private follow(gate?: HTMLElement) {
    this.gate = gate
    if (!gate) {
      this.covered = Infinity
      this.slideTo(this.restTop())
      return
    }
    const place = () => this.placeGate(),
      watcher = new ResizeObserver(() => {
        // The window goes when the player enters or turns back.
        if (gate.isConnected) return place()
        watcher.disconnect()
        window.visualViewport?.removeEventListener('resize', place)
      })
    // The form changes its height, and the keyboard of a phone takes room.
    watcher.observe(gate)
    window.visualViewport?.addEventListener('resize', place)
    place()
  }

  private placeGate() {
    const { gate } = this
    if (!gate) return
    const pixel = this.frontCamera.zoom / pixelRatio(),
      safe = safeArea(),
      whole = this.scale.height / pixelRatio(),
      view = window.visualViewport,
      // Whoever zooms into the page moves nothing.
      height = view && view.scale < 1.01 ? view.height : whole
    // The keyboard covers the home indicator.
    safe.bottom = Math.max(0, safe.bottom - (whole - height))
    const { sign, panel } = placeGate(
      height,
      this.restTop() * pixel,
      SIGN * pixel,
      gate.offsetHeight,
      safe,
    )
    gate.style.top = `${panel}px`
    gate.style.maxHeight = `${height - safe.top - safe.bottom - 24}px`
    this.covered = (panel + gate.offsetHeight) / pixel
    this.slideTo(sign / pixel)
  }

  private slideTo(to: number) {
    this.slide?.stop()
    const from = this.slid ?? this.restTop(),
      still = matchMedia('(prefers-reduced-motion: reduce)').matches
    this.slide = this.tweens.addCounter({
      from,
      to,
      duration: still ? 1 : SLIDE,
      ease: 'Cubic.easeOut',
      onUpdate: (tween) => {
        this.slid = tween.getValue() ?? to
        this.hang()
      },
      onComplete: () => {
        this.slid = this.gate ? to : undefined
        this.hang()
      },
    })
  }

  /** The top of the sign, so that it hangs in the middle of the sky if there is room. */
  private restTop(height = this.scale.height / this.frontCamera.zoom) {
    const { zoom } = this.cameras.main,
      scale = zoom / this.frontCamera.zoom,
      roofs =
        TitleVillage.roofs(height / scale, (TEXTS + this.free.bottom) / scale) *
        scale
    return Math.max(8 + this.free.top, Math.floor((roofs - BOARD - 22) / 2))
  }

  /** Where the top of the sign is now. */
  private signTop(height: number) {
    return this.slid === undefined
      ? this.restTop(height)
      : Math.round(this.slid)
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
      art = artZoom(this.scale.height, zoom),
      { top, bottom } = safeArea()
    this.free = {
      top: Math.ceil((top * pixelRatio()) / zoom),
      bottom: Math.ceil((bottom * pixelRatio()) / zoom),
    }
    this.cameras.main.setOrigin(0, 0).setZoom(art)
    this.frontCamera
      .setSize(this.scale.width, this.scale.height)
      .setOrigin(0, 0)
      .setZoom(zoom)
    this.village.resize(this.scale.width / art, this.scale.height / art, {
      w: (240 * zoom) / art,
      h: ((TEXTS + this.free.bottom) * zoom) / art,
    })
    this.hang()
    this.placeGate()
  }

  /** Puts the sign, its board and the texts in their places. */
  private hang() {
    const { zoom } = this.frontCamera,
      width = this.scale.width / zoom,
      height = this.scale.height / zoom
    this.board.forEach((part, i) => {
      const w = 236 - i * 2 - (i > 1 ? 2 : 0),
        h = 22 - i * 2 - (i > 1 ? 2 : 0)
      part
        .setPosition(
          Math.floor((width - w) / 2),
          this.signTop(height) + BOARD + (22 - h) / 2,
        )
        .setSize(w, h)
        // Whoever signs in has started already.
        .setVisible(!this.gate)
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
    // Both lines at the bottom go together, so that none is cut in half.
    const free = !this.gate || this.covered < height - this.free.bottom - 36
    for (const { text, top, own } of this.lines)
      text
        .setPosition(Math.floor(width / 2), Math.floor(top(height)))
        .setVisible(own ? !this.gate : free || top(height) < height / 2)
  }
}
