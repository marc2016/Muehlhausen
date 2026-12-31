# Proposal

Issue: #8

## Why

The owner wants to zoom out far enough to see a whole field, because tractors with trailers come next (#9). So far the view has one fixed size.

## What Changes

- The player zooms out and in with the mouse wheel, the keys + and -, two fingers or two buttons.
- The furthest view shows about 300 metres or more, enough for the fields of the village.
- Pixels stay whole at every step, and a wide view fills up quickly without stopping the game.

## Capabilities

### New Capabilities

- `map-view`: how much of the map the player sees and how that changes.

### Modified Capabilities

None.

## Impact

- **Code**: `frontend/src/map/zoom.ts` and `reduce.ts` are new; `map.ts` can draw reduced ground and pictures; `MapScene.ts`, `hud.ts` and `fleet.ts` use them.
