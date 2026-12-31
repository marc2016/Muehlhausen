# Proposal

Issue: #114

## Why

The owner wants to sprint, with a stamina bar. On phones this only works if several fingers count at once: one on the joystick, others to sprint and jump.

## What Changes

- On foot the character runs 1.7 times as fast while Shift is held, or R2 on touch screens. A short tap on R2 goes on sprinting until the player stops, so that the thumb is free to jump.
- Sprinting uses up stamina, which comes back afterwards. A small bar above the character shows it while some is missing.
- It also works inside houses, and other players see the legs move faster.

### Assumptions (not yet confirmed by the owner)

- The stamina lasts for six seconds and is back after eight. Whoever uses up all of it can sprint again when 30 % is back.
- Jumping costs no stamina.

## Capabilities

### New Capabilities

- `sprinting`: sprinting on foot and the stamina it takes.

### Modified Capabilities

- `touch-controls`: tells how the buttons for sprinting and jumping work together with the joystick.

## Impact

- **Code**: new `frontend/src/map/stamina.ts`; `player.ts`, `controls.ts`, `MapScene.ts`, `HouseScene.ts`, `others.ts`. The server stays as it is.
