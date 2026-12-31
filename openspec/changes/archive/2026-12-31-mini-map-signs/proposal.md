# Proposal

Issue: #33

## Why

The mini map shows only the player. Whoever plays together wants to find the others, and an errand is easier when its goal is on the map.

## What Changes

- The mini map and the map of the village mark the other players and the goal of the current errand.
- A goal outside the mini map appears at its edge, in its direction.
- The open map of the village follows the other players.

### Assumptions (chosen without asking, easy to change)

- All other players have the same colour, and players outside the mini map are not shown at its edge.
- Doors where somebody needs help are not marked; the arrow below the bag leads there.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `mini-map`: marks for others and for the goal of an errand.

## Impact

- **Code**: `minimap.ts`, `village.ts`, `hud.ts`, `MapScene.ts` and a getter in `play.ts`. The server stays as it is.
