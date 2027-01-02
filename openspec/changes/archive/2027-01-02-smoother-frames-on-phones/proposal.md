# Proposal

Issue: #358, #442, #364, #670
Version: patch

## Why

On a phone a frame has about 16 ms. Some work was done in one go and took a whole frame or more by itself, which is felt as a stutter: a villager who looks for a way (up to 50 ms in the test browser), a new piece of snow on the streets (up to 34 ms), the picture of a person who carries something. Other work was small but asked about every vehicle, track or spruce of the whole map in every frame, and the map has become five times as wide.

## What Changes

- Villagers look for their ways bit by bit over several frames, one after the other.
- New pieces of snow on the streets are worked out row by row over several frames, those beside the view before they are seen.
- When many people need new pictures at once, some show the one before for a frame or two. Outlines are drawn faster.
- The player on foot and at the wheel is checked only against the vehicles nearby, and footprints only against the tracks nearby.
- In the furthest view the game remembers for a second or two how a thing looks that may hide somebody, and looks for what changes by itself only in the part of the map in view.

## Capabilities

### Modified Capabilities

- `passers-by`: how the search for ways is spread.
- `map-view`: what is spread over several frames and what is remembered.

## Impact

- **Code**: `frontend/src/map/` (`scout.ts` is new), `frontend/src/vehicles/fleet.ts`, `frontend/src/MapScene.ts`
- **Server, map files**: none
