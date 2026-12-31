# Proposal

Issue: #152, #154, #155, #156

## Why

The game stutters while the player walks or drives, because new pieces of ground are drawn between two frames, each for up to 50 ms. The furthest view takes many seconds to fill and consists of thousands of objects. Every step of an animal or passer-by makes a new texture, and the pictures of vehicles are kept for ever.

## What Changes

- The ground is drawn in the background, ahead of where the player goes.
- In the two furthest steps, houses, trees and fences are part of large pieces, which are drawn in the background too.
- Small pictures share a few large textures, and those of a walking figure are used again.
- The pictures of vehicles stay within 16 MB, and the images of the map take one byte per pixel where one is enough.
- The debug display names the memory that kept pictures take, and says so when the game stuttered often since it was opened. On the owner's tablet it had reported no problems after 29 stutters.

### Assumptions (not yet confirmed by the owner)

- In the furthest step, animals of only a few pixels are left out.
- After a jump to another place the view stays dark until the ground is there, for two seconds at the most.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `map-view`: new ground does not stop the game, wide views fill quickly, and pictures take a limited amount of memory.
- `debug-display`: shows the memory of kept pictures and names stutters of some time ago.

## Impact

- **Code**: new `paint.ts`, `paint.worker.ts`, `painter.ts`, `pixels.ts`, `slots.ts` and `standing.ts` in `frontend/src/map/`, and `frontend/src/vehicles/album.ts`; `MapScene.ts`, `map.ts`, `textures.ts`, `streetsnow.ts`, `fleet.ts` and the debug display. The server stays as it is.
