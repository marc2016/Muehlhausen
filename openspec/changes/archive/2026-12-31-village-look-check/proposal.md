# Proposal

Issue: #230, #231

## Why

The owner asked for a check of the whole village for things that float in the air or are covered wrongly by something else. All 91 parts of the map with buildings were looked at in a browser, and the data of the map was searched for things inside houses, on streets and in water. Two things were plainly wrong.

## What Changes

- Garages that stand one behind the other from north to south show one row of roofs. Before, each showed a strip of roof and a strip of wall, so that a row looked like a tower of slabs.
- A vegetable bed in winter shows snowy rows with earth between them and some kale. Before, it was a plain pale rectangle that looked like a plate in the snow.

Found as well, and left as issues of their own: parked vehicles on lawns (#232) and small garden things that seem to stand on a roof (#233).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `village-map`: rows of garages and winter beds are recognisable.

## Impact

- **Code**: `frontend/src/map/map.ts`, `frontend/src/map/houses.ts`. The data of the map and the server stay as they are.
