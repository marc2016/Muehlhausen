# Proposal

Issue: #715
Version: minor

## Why

Houses, roofs and kerbs look too perfect. The owner wants them more natural and organic, with a little dirt and moss, ivy on a house now and then and weeds at the edge of the street, but not run down. Of two drafts the owner chose the stronger one ("B: etwas mehr").

## What Changes

- Tiled roofs get moss, lichen and single tiles of another shade; flat roofs get dried puddles and some moss at the edge.
- Walls get dirt at their foot, streaks below gutters and sills, and seldom a fine crack or a place where the plaster has come off.
- About one house in thirteen has ivy or a vine, which turns red in autumn and is bare in winter.
- Weeds grow in places along the kerb and at the foot of houses, except in winter.
- Each house has its own age, and about a quarter are nearly clean. A house that was painted in the game has a clean wall.
- Houses, barns, garages and halls take part.

### Assumptions (not confirmed by the owner)

- Buildings with a picture of their own, such as the school, the stations and the town hall, stay as they are.
- The weeds at the kerb are part of the ground. They are not among those that players pull out for the village cleaning.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `village-map`: signs of age on buildings and along kerbs.

## Impact

- **Frontend**: `frontend/src/map/wear.ts`, called where houses, barns and garages are painted; the ground along kerbs in `map.ts`.
- **Map and backend**: none.
