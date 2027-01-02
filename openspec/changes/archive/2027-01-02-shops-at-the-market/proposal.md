# Proposal

Issue: #621
Version: minor

## Why

The town of Unna is on the map (#404), but behind its fronts there are only homes, and the stalls of the weekly market are only to look at. The owner wants shops at the market place, as one part of #585.

## What Changes

- Three houses on the north side of the market place become shops to walk into: an ice cream parlour behind the parasols, a bookshop beside it, and a florist.
- The ice cream parlour hands ice cream, coffee and cake over the counter, like the pub does with its food.
- The florist sells bunches of the flowers that are in season. A bunch is enough to bind a bouquet, so there are flowers in winter too.
- The bookshop sells three short books. They stay in the bag and can be read there.
- The stalls of the weekly market sell fruit and vegetables or flowers, and somebody stands behind each of them.
- The shops are among the places on the map, have light in their windows during opening hours, and villagers of the town shop there.

### Assumptions (not confirmed by the owner)

- Which shops there are, their fronts, rooms and keepers are invented. The signs only say what is sold; no real business is named.
- Shops and stalls are always open, like the village shop; only the light in the windows follows opening hours.
- The books were written for the game.

## Capabilities

### New Capabilities

- `market-shops`: the shops and stalls at the market place of Unna.

### Modified Capabilities

None.

## Impact

- **Map**: `shops` in `tools/map/source/town/town.json`. No building is added or removed, so all keep their number.
- **Frontend**: `frontend/src/map/marketShops.ts`, new goods in `frontend/src/play/goods.ts`, `frontend/src/books/`.
- **Backend**: none.
