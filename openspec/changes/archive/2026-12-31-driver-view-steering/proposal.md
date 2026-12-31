# Proposal

Issue: #296

## Why

On a computer a vehicle goes to where the pressed key points on the screen. The owner also wants tank controls: the keys steer as seen from the driver.

## What Changes

- A switch in the options of the phone chooses how the keys drive vehicles. The present way stays the default, and the browser remembers the choice.
- With tank controls W and S, or up and down, drive forwards and backwards; A and D, or left and right, steer.
- Backwards the rear goes to the side of the pressed key, and so does a trailer.
- A helicopter then also turns on the spot and flies slowly backwards; bicycles, skateboards and skates roll slowly backwards.
- The help text of a vehicle names the keys of the chosen way.

### Assumptions (not yet confirmed by the owner)

- Walking stays as it is.
- The switch is shown only where the main pointer is a mouse. The controller of touch screens stays as it is.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `vehicles`: a second way to drive with the keys.

## Impact

- **Code**: `controls.ts`, `MapScene.ts`, `phone/phone.ts`, `vehicles/drive.ts`, `vehicles/fleet.ts` and `vehicles/helicopter.ts` in `frontend/src/`. The server stays as it is.
