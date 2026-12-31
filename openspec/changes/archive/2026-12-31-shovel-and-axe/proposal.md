# Proposal

Issue: #150

## Why

The owner asked for a shovel and for an axe that fells trees, which then grow again at the same place, and chose all eight ideas that were proposed with pictures.

## What Changes

- The bag offers a shovel and an axe. Both are used with the same button as the other devices.
- Axe: a few strikes fell a tree. It tips over, a stump stays, and the logs go into the bag as firewood. The tree grows again at the same place.
- Shovel: digs holes in soft ground. There may be a treasure, which the metal detector finds, or a worm, with which fish bite faster. Flowers and trees can be planted in a hole and grow with the days. In winter it clears snow from paths and streets, and neighbours are thankful.
- All players see felled trees, holes, plants and cleared places, also after a restart of the server.
- More firewood fits into the bag, so that one tree is enough for two fires.

### Assumptions (not yet confirmed by the owner)

- A felled tree is full grown after one real day, planted trees and flowers too. Holes close after ten minutes, and snow lies again after two hours.
- Twelve treasures are buried at a time for each player. A new one appears elsewhere when one is dug up.
- Planted trees never block the way, and flowers fade after a week.

## Capabilities

### New Capabilities

- `village-marks`: what players change in the village and all others see.

### Modified Capabilities

- `devices`: shovel and axe, and bait for the fishing rod.
- `finds`: buried treasures.
- `camping`: logs from felled trees, and room for more firewood.

## Impact

- **Frontend**: new folder `frontend/src/marks/`, additions to `gear/`, `MapScene.ts`, the map, the bag, the saved game and the sounds.
- **Backend**: `Marks.java`, a new table, and a new message in `Village.java`.
