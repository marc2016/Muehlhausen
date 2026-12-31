# Proposal

Issue: #31

## Why

The screen shows about 40 metres of a village that is 1.4 kilometres wide, so players lose track of where they are. The owner asked for a mini map.

## What Changes

- Add a small map below the name of the street. It shows the surroundings of the player and moves along.
- The displays on the left stand below each other, so that the mini map moves down when the display of the place grows.

### Assumptions (not yet confirmed by the owner)

- The mini map shows the surroundings, about 280 metres across, not the whole village at once.
- It is always visible and cannot be opened or closed.

## Capabilities

### New Capabilities

- `mini-map`: what the small map shows and where it stands on the screen.

### Modified Capabilities

None.

## Impact

- **Code**: adds `frontend/src/map/minimap.ts`; small changes to `hud.ts`, `MapScene.ts` and `style.css`.
- **Data**: none. The mini map is made from the map that the game has loaded anyway.
