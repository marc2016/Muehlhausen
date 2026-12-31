import type { Input, Types } from 'phaser'

export type Keys = Types.Input.Keyboard.CursorKeys &
  Record<string, { isDown: boolean }>

/** What is held on the controller of touch screens. */
export const held = { x: 0, y: 0, gas: false, brake: false, a: false }

/** Less than this is no walking, as in `walk`. */
export const moves = (x: number, y: number) => Math.hypot(x, y) >= 0.15

export const walkKeys = (input: Input.InputPlugin) =>
  input.keyboard!.addKeys('UP,DOWN,LEFT,RIGHT,W,A,S,D,SHIFT') as Keys

/** The direction from the keys, the joystick or the finger; at most 1 long. */
export function direction(
  input: Input.InputPlugin,
  keys: Keys,
): [number, number] {
  const down = (...names: string[]) =>
    names.some((name) => keys[name].isDown) ? 1 : 0
  let x = down('RIGHT', 'D') - down('LEFT', 'A'),
    y = down('DOWN', 'S') - down('UP', 'W')
  if (!x && !y && (held.x || held.y)) return [held.x, held.y]
  // Two fingers zoom.
  if (input.pointer1?.isDown && input.pointer2?.isDown) return [0, 0]
  const finger = [input.mousePointer, input.pointer1].find((p) => p?.isDown)
  if (!x && !y && finger) {
    // Fifty pixels of the page are full speed.
    const reach = 50 * devicePixelRatio
    x = (finger.x - finger.downX) / reach
    y = (finger.y - finger.downY) / reach
  }
  const length = Math.max(1, Math.hypot(x, y))
  return [x / length, y / length]
}
