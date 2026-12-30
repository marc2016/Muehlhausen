import { Scene } from 'phaser'

import { fetchServerInfo, serverStatusText } from './server'

/** The pixel font. Its grid is 8 pixels, so sizes are multiples of 8. */
export const FONT = '"Press Start 2P"'

/** The first scene: the name of the game, its version and the server's state. */
export class TitleScene extends Scene {
  constructor() {
    super('title')
  }

  create() {
    const { width, height } = this.scale
    this.add.rectangle(0, 0, width, height, 0x8fd3e8).setOrigin(0)
    this.add.rectangle(0, height - 70, width, 70, 0x6aa84f).setOrigin(0)
    this.add.rectangle(0, height - 70, width, 4, 0x4e8a3a).setOrigin(0)

    this.write(80, 'Mühlhausen', 32)
    this.write(height - 48, `Version ${__APP_VERSION__}`, 8)
    const status = this.write(height - 28, 'Verbinde mit Server ...', 8)

    void fetchServerInfo().then((info) => {
      // The scene may have been left while the server was asked.
      if (status.active) status.setText(serverStatusText(info))
    })
  }

  /** Writes a centred line whose top is at y. */
  private write(y: number, text: string, size: number) {
    return this.add
      .text(this.scale.width / 2, y, text, {
        fontFamily: FONT,
        fontSize: size,
        color: '#2b2b3a',
      })
      .setOrigin(0.5, 0)
  }
}
