import { type GameObjects, Scale, Scene, Scenes } from 'phaser'

import { fetchServerInfo, serverStatusText } from './server'

/** The pixel font. Its grid is 8 pixels, so sizes are multiples of 8. */
export const FONT = '"Press Start 2P"'

/** The first scene: the name of the game, its version and the server's state. */
export class TitleScene extends Scene {
  private lines: { text: GameObjects.Text; top: (height: number) => number }[] =
    []
  private meadow!: GameObjects.Rectangle
  private edge!: GameObjects.Rectangle

  constructor() {
    super('title')
  }

  create() {
    this.cameras.main.setBackgroundColor(0x8fd3e8)
    this.meadow = this.add.rectangle(0, 0, 1, 70, 0x6aa84f).setOrigin(0)
    this.edge = this.add.rectangle(0, 0, 1, 4, 0x4e8a3a).setOrigin(0)

    this.lines = []
    this.write((height) => height * 0.3, 'Mühlhausen', 32)
    this.write(
      (height) => height * 0.3 + 64,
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
    void fetchServerInfo().then((info) => {
      // The scene may have been left while the server was asked.
      if (status.active) status.setText(serverStatusText(info))
    })

    this.layout()
    this.scale.on(Scale.Events.RESIZE, this.layout, this)
    this.events.once(Scenes.Events.SHUTDOWN, () =>
      this.scale.off(Scale.Events.RESIZE, this.layout, this),
    )
    const play = () => this.scene.start('map')
    this.input.once('pointerup', play)
    this.input.keyboard?.once('keydown-ENTER', play)
    this.input.keyboard?.once('keydown-SPACE', play)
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
        Math.floor(Math.min(this.scale.width / 340, this.scale.height / 240)),
      ),
      width = this.scale.width / zoom,
      height = this.scale.height / zoom
    this.cameras.main.setOrigin(0, 0).setZoom(zoom)
    this.meadow.setPosition(0, height - 70).setSize(width, 70)
    this.edge.setPosition(0, height - 70).setSize(width, 4)
    for (const { text, top } of this.lines)
      text.setPosition(Math.floor(width / 2), Math.floor(top(height)))
  }
}
