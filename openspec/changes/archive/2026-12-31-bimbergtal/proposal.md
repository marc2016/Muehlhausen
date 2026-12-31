# Proposal

Issue: #170

## Why

The owner asked for the Bimbergtal, the valley that begins right behind the southern edge of the map. It can be reached from the village on foot and gives room for walks, away from the streets.

## What Changes

- The map grows by 1024 metres to the south, to just beyond the motorway A 44. Nothing in the village moves, so saved places stay valid.
- New there: the Lünerner Bach and the Kessebürener Bach, woods, meadows and paths, the dam that holds back floods, Gut Bimberg with its paddocks and horses, the solar field beside the motorway, the rest area and the southern part of the industrial area.
- The motorway is closed to players. It crosses the valleys on viaducts, below which one walks; the deck then turns transparent.
- Roofs, fields and trees of the valley are read from two aerial images that the owner supplied.

### Assumptions (not yet confirmed by the owner)

- The part of the valley south of the motorway stays out for now, because a map of the whole valley would be nearly three times as large as before.
- The motorway carries no moving cars. Horses, hay and bales at Gut Bimberg are invented.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `village-map`: the valley, the dam, the estate and the motorway.

## Impact

- **Map tools**: `tools/map/` with new sources, among them `source/bimberg.json`, drawn by hand.
- **Code**: new `frontend/src/map/viaduct.ts`; `map.ts`, `minimap.ts`, `houses.ts`, `animals.ts`, `trains.ts` and `MapScene.ts`. The server stays as it is.
