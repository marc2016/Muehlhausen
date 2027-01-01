# Proposal

Issue: #464

## Why

The map ended at the western rim of Mühlhausen. Marc wants the neighbouring district Uelzen built next, with a railway station, after street photos, OpenStreetMap and aerial images.

## What Changes

- The map grows by 960 metres to the west. Uelzen lies there with its streets, houses, gardens, fields and woods, and one walks or drives there without a gap.
- The houses along the Uelzener Dorfstraße and the Twiete look like those on street photos, as far as the newer aerial images agree.
- Uelzen gets a station on the line from Soest to Unna, beside the level crossing of the Twiete. The regional trains stop there and take players along between Mühlhausen and Uelzen.
- The line from Unna to Hamm, which passes Uelzen in the west, has trains and gates too.
- The closed ways in the west move to the new rim, and with them the building site of Unna.

### Assumptions (not yet confirmed by the owner)

- There is no real station in Uelzen, so its place is invented. The next station of the loop stays as it is; who wants to go on round the village changes in Mühlhausen.
- The map is a rectangle, so a part of the industrial estate Unna-Ost south of Uelzen comes along, with plain halls.
- Street photos exist only along two streets, from 2017 and 2019. All other houses are invented as in Mühlhausen, with the roofs from the aerial images.

## Capabilities

### Modified Capabilities

- `village-map`: Uelzen belongs to the map and has a station.
- `trains`: the regional trains carry players between two stations, and trains run on the line to Hamm.
- `mini-map`: the maps show the larger area.

## Impact

- **Map files**: wider by 960 metres; `world.json` gets `west` and `branch`.
- **Coordinates**: the origin stays. Places in the west have a negative `x`, so that saved games, notes and everything in Mühlhausen keep their place.
- **Code**: everything that took 0 as the western rim uses `GameMap.left` and `GameMap.right`.
- **Server**: no change, it does not know the size of the map.
