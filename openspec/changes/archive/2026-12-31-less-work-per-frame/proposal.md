# Proposal

Issue: #313, #314

## Why

A check of the game's speed found work that every frame does although nothing on the screen needs it. Three checks looked at every vehicle of the village. At night the picture of the light was painted on a canvas and sent to the graphics chip in every frame, and in a thunderstorm each step of each drop was a rectangle of its own, some thousands per frame.

## What Changes

- The nearest vehicle and the vehicles in the way of a car are found by first ruling out all that are too far away. The same for trains came with the round line (#328) meanwhile.
- The light at night is put together on the graphics chip from three pictures of lamps. While nothing in it changes, it is not drawn again.
- Rain is two pictures that repeat, one for the far and one for the near drops, instead of single rectangles. It looks as before: slanted by the wind, denser and longer in harder rain, and it stays in the village when the view moves.

Measured in a test browser without a graphics chip, 8 s each: the game's own work per frame went from 7.2 to 4.8 ms standing in a thunderstorm at night and from 12 to 9 ms walking, and no picture is sent to the graphics chip any more (before: one per frame). On a summer day it went from 4.9 to 4.6 ms standing and from 8.4 to 7.9 ms walking.

### Not in this change

- Planning the ways of cars and the paths of passers-by with less work: #333.
- The snow on the streets. It already keeps to a limit per frame; what is left is the first picture of a piece of street, which belongs to zooming out (#316).

### Assumptions (not yet confirmed by the owner)

- The rain may repeat every 256 pixels of the art, which nobody should notice in two layers of different speed.
- Drawing the two layers of rain over the whole screen is cheap for a real graphics chip. The test browser has none, so this was not measured.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `weather`: rain costs the same however hard it falls.
- `vehicles`: what happens near a place does not look at vehicles far away.

## Impact

- **Code**: `darkness.ts` and `rain.ts` in `frontend/src/map/`; `fleet.ts` and `traffic.ts` in `frontend/src/vehicles/`; `MapScene.ts`. The server stays as it is.
