# Proposal

Issue: #65

## Why

On phones the player walks and drives by dragging a finger over the picture, which nothing on the screen shows. The owner plays on an iPhone and wants a floating controller over the playing field instead, "with joystick, R1, R2 etc.".

## What Changes

- Touch screens show a half transparent controller: a joystick at the bottom left, A and B at the bottom right, and the shoulder buttons L1, L2, R1 and R2.
- In a vehicle R2 accelerates and L2 brakes and goes backwards, while the joystick steers. The joystick alone still drives as well.
- The other buttons do what the buttons with text did so far: get in and out, honk, hitch and jump. A and B also answer the question at a door.
- The other displays make room for it. Mouse and keyboard stay as they are.

## Capabilities

### New Capabilities

- `touch-controls`: the controller on touch screens.

### Modified Capabilities

- `vehicles`: on touch screens the buttons of the controller are always there and dimmed when there is nothing to do.

## Impact

- **Code**: `frontend/src/pad/` is new; `controls.ts`, `hud.ts`, `MapScene.ts`, `play.ts`, `panel.ts` and `style.css` use it.
