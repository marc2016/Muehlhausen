import type { Input, Types } from 'phaser'

export type Keys = Types.Input.Keyboard.CursorKeys &
  Record<string, { isDown: boolean }>

export const walkKeys = (input: Input.InputPlugin) =>
  input.keyboard!.addKeys('UP,DOWN,LEFT,RIGHT,W,A,S,D') as Keys

/** The direction from the keys or from the finger; at most 1 long. */
export function direction(
  input: Input.InputPlugin,
  keys: Keys,
): [number, number] {
  const down = (...names: string[]) =>
    names.some((name) => keys[name].isDown) ? 1 : 0
  let x = down('RIGHT', 'D') - down('LEFT', 'A'),
    y = down('DOWN', 'S') - down('UP', 'W')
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
