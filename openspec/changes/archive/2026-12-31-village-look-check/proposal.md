# Proposal

Issue: #230, #231, #232, #233

## Why

The owner asked for a check of the whole village for things that float in the air or are covered wrongly by something else. All 91 parts of the map with buildings were looked at in a browser, and the data of the map was searched for things inside houses, on streets and in water. Four things were wrong.

## What Changes

- Garages that stand one behind the other from north to south show one row of roofs. Before, each showed a strip of roof and a strip of wall, so that a row looked like a tower of slabs.
- A vegetable bed in winter shows snowy rows with earth between them and some kale. Before, it was a plain pale rectangle that looked like a plate in the snow.

- Low things of the gardens, such as tables, clothes lines, sheds and beds, no longer stand so close behind a building that only their top shows above its roof, as if they stood on it. About a hundred of them are gone from the map.
- A car behind a garage whose gate is on the far side stands there only where the drive leads; nine cars stood on lawns. The tractor near the start stands at the end of its street instead of on the lawn beside the garages.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `village-map`: rows of garages and winter beds are recognisable.

## Impact

- **Code**: `frontend/src/map/map.ts`, `frontend/src/map/houses.ts`, `frontend/src/vehicles/parked.ts`, `tools/map/build_map.py`.
- **Data**: `frontend/public/map/world.json` is built again; only `things` changes. The server stays as it is.
