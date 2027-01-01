# Proposal

Issue: #492
Version: patch

## Why

Marc looked at the traffic signs and the street lamps. Some signs stand in gardens or far from their street and look odd. Most street lamps stand in the middle of the pavement, so that one hardly gets past.

## What Changes

- Traffic signs look like the real ones of the German road traffic regulations (StVO): right proportions, real pictograms, readable figures and letters. This includes bus stops, street name signs and direction signs.
- Each traffic sign stands at the edge of its street on the right-hand side for its traffic: right behind the pavement, or beside the road where there is none. None stands behind the fence of a garden.
- Street lamps stand behind the pavement instead of in its middle.
- Lamps and signs stop a player only at their post and no longer on up to four square metres.

### Assumptions (not yet confirmed by the owner)

- The pavements keep their width. With the lamps behind them and thin posts there is enough room, and nothing else on the map has to move.
- All signs show their front to the player, also those for traffic that comes from the south, as nobody could read them otherwise.
- The signs stay larger than life, like before, so that one can read them.

## Capabilities

### Modified Capabilities

- `village-map`: how signs look, where signs and lamps stand, and how much room they leave.

## Impact

- **Map**: `tools/map/signs.py` places signs and lamps as the last step; only they move.
- **Game**: `frontend/src/map/signs.ts` draws the signs; `map.ts` knows thin posts; vehicles look for obstacles a little more closely.
