import type { Sound } from '../sound/sound'

/** Turns the music of the title on and off without starting the game. */
export class MusicButton {
  private readonly sound: Sound
  private readonly button = document.createElement('button')
  private readonly end = new AbortController()
  /** What was heard when the button was pressed; the press itself may start the sound. */
  private heard: boolean | null = null

  constructor(sound: Sound) {
    this.sound = sound
    const { button } = this,
      { signal } = this.end
    button.type = 'button'
    button.className = 'title-music'
    button.addEventListener('pointerdown', () => (this.heard = sound.musical), {
      signal,
    })
    button.addEventListener(
      'click',
      () => {
        this.toggle(this.heard ?? sound.musical)
        this.heard = null
        // Enter starts the game again instead of pressing the button.
        button.blur()
      },
      { signal },
    )
    // Enter and the space bar press the button and do not start the game.
    button.addEventListener(
      'keydown',
      (event) => {
        if (event.key === 'Enter' || event.key === ' ') event.stopPropagation()
      },
      { signal },
    )
    addEventListener(
      'keydown',
      (event) => {
        const { key, repeat, ctrlKey, metaKey, altKey, target } = event
        if (key.toLowerCase() !== 'm' || repeat) return
        if (ctrlKey || metaKey || altKey) return
        // Whoever writes a name with an M means no music.
        if (target instanceof HTMLInputElement) return
        this.toggle(sound.musical)
      },
      { signal },
    )
    this.update()
    document.body.append(button)
  }

  /** Shows what can be heard, which also changes when the browser allows sound. */
  update() {
    const { button } = this,
      on = this.sound.musical,
      icon = on ? 'music' : 'music-off'
    if (button.dataset.icon === icon) return
    button.dataset.icon = icon
    button.ariaLabel = on ? 'Musik ausschalten' : 'Musik einschalten'
    button.title = `${button.ariaLabel} (M)`
  }

  remove() {
    this.end.abort()
    this.button.remove()
  }

  private toggle(on: boolean) {
    this.sound.choose(on ? 'effects' : 'all')
  }
}
