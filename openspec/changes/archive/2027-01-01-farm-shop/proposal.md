# Proposal

Issue: #551
Version: minor

## Why

At the dairy farm stood an open stall, and beside it two small buildings that looked like garages. The owner marked all three on the map: the stall goes, and the two buildings are one small farm shop. They asked to look at the aerial image, and to invent the rest.

## What Changes

- The stall is gone.
- The two buildings are the farm shop. As on the aerial image, a low part with a hipped roof stands in front of the farmhouse, and a narrow wing runs back into the yard behind it.
- The shop has a front of boards with a sign, two windows, a green door and an awning, with crates and a board in front of it. One can go in.
- Inside there are shelves with what the farm and its fields give: fruit and vegetables with those of the season, milk, eggs, cheese, sausages, bread, flour, and, new in the game, apple juice and ice cream.
- Its counter buys vegetables, eggs and milk, as the stall did, for the same Taler.
- It is among the places on the map, and villagers who live nearby shop there.

### Assumptions (not confirmed by the owner)

- No photo shows the front, so the front, the sign, the room, the person at the counter and the goods are invented. The sign says only "Hofladen".
- The shop is always open, like the village shop.

## Capabilities

### New Capabilities

- `farm-shop`: the shop of the dairy farm.

### Modified Capabilities

- `own-patch`: the farm shop buys what the farm gives, not a stall.

## Impact

- **Map**: three entries in `tools/map/source/farm.json`. No building is added or removed, so all keep their number.
- **Frontend**: `frontend/src/map/farmShop.ts`, goods and two new foods, and the code of the stall is gone.
- **Backend**: none.
