# Proposal

Issue: #404
Version: minor

## Why

Marc wants the town of Unna in the game and chose on 2027-01-01 the old town and everything between it and Uelzen, without a break.

## What Changes

- The map grows by 2176 metres to the west: about 4,400 buildings, from the Kurpark in the north to the southern ring, from the Westfriedhof to the industrial estate that Uelzen already begins.
- The old town looks like one: paved streets and squares, rows of town houses, half-timbered houses, the market place with its fountain, the Stadtkirche, and no village gardens in between.
- The known places can be recognised and navigated to: market place, Stadtkirche, station, town hall, police station, hospital, Lindenbrauerei, Kreishaus, Kurpark, and the ambulance station at the eastern edge of the town.
- One drives from Mühlhausen through Uelzen into the town. The building sites at the old rim go away; the new rim is closed like the old one.
- **Later, in #585:** jobs from the police and ambulance station, trains and buses that stop in Unna, shops that one can enter.

### Assumptions (not yet confirmed by the owner)

- Houses without a photo get a made-up front that suits their age and place, as in Mühlhausen.
- The ambulance station, which the map data still show as a building site, is finished in the game.
- Names of firms are left out, as in the rest of the map.
- Trains pass through the town without stopping until #585 is done.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `village-map`: the town belongs to the map, and the closures move to its new rim.

## Impact

`tools/map/` (a third part of the map, rules for dense blocks, files written by hand), the files in `frontend/public/map/`, drawings in `frontend/src/map/` for the church, the fountain and the fronts, and everything that goes over the whole map: passers-by, traffic, animals, the mini map. Needs #584 first. Saved games stay valid, because the origin and the numbers of all houses stay.
