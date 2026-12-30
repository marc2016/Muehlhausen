# Proposal

Issue: #3

## Why

The game is set in the real village of Unna-Mühlhausen, so the player has to recognise its streets, streams and houses. The owner asked for the map to be built from OpenStreetMap, in the look of the first pixel drafts, with streets that a car can use (#6).

## What Changes

- Add `tools/map/`: a script that downloads the OpenStreetMap data of the village, a snapshot of that data, and a script that turns it into the map.
- Add `frontend/public/map/`: the finished map, about 930 KB for 1408 × 1536 metres.
- Add a preview page that shows the map outside the game, on foot and by car, in all four seasons.
- Then show the map in the game and let the player walk through it.

### Decided by the owner

- Streets are wider than in the first version and made of asphalt, not cobbles.
- The map shows more detail, among it fences and traffic lights, and houses look closer to the real ones.
- Roofs, trees and fields follow the official aerial images, and the pixel art has twice the resolution of the drafts.
- Streets look German: kerbs, gullies, street name signs, traffic signs, letter boxes and delineators.
- Differences in height are visible.

### Assumptions (not yet confirmed by the owner)

- The map covers Mühlhausen with a strip of Uelzen in the west and the Werler Straße in the south.

## Capabilities

### New Capabilities

- `village-map`: what the map shows, where its data comes from and how it can be used.

### Modified Capabilities

None.

## Impact

- **Code**: adds `tools/map/` (Python, only needed to rebuild the map) and `frontend/public/map/`; the game scene follows in `frontend/`.
- **Licence**: the map data is a database derived from OpenStreetMap and stays under the ODbL. The game has to show "© OpenStreetMap contributors".
