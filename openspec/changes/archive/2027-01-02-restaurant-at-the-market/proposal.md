# Proposal

Issue: #639
Version: minor

## Why

The house behind the parasols at the market place of Unna (point 52 of the owner on the map) is a large café and restaurant in reality. Since #621 there is an invented ice cream parlour in it.

## What Changes

- The house becomes a large restaurant with a dark front, tables in its windows and a red awning. Three rows of red parasols stand in front of it, as the aerial image shows.
- Inside there are a long bar, benches of red leather and tables for twenty guests. How many come depends on the hour.
- At the bar one orders from a card: breakfast until noon, and burgers, pasta, schnitzel, salad, waffles and drinks all day. Breakfast, burger and pasta are new.
- The ice cream parlour moves to the white house on the west side of the square and stays as it is.

### Assumptions (not confirmed by the owner)

- The sign says CAFÉ SONDERAUSGABE, an invented name that the owner asked for instead of the real one.
- Front, room, staff, card and prices are invented. It is always open, like the other shops.

## Capabilities

### New Capabilities

- `market-restaurant`: the large restaurant at the market place of Unna.

### Modified Capabilities

None. The requirements on the ice cream parlour do not say in which house it is.

## Impact

- **Map**: `shops` and `things` in `tools/map/source/town/town.json`. No building is added or removed, so all keep their number.
- **Frontend**: `frontend/src/map/bistro.ts`, three new meals in `frontend/src/play/`.
- **Backend**: none.
