# Design

- One long line through Uelzen, the village and to the lake was tried first. It shared most of its stops with the round through the village, so there are three short lines instead.
- Each line is a closed way in `LINES` in `line.ts`, given for both directions. Uelzen and the lake are at the end of a street, so a bus turns there on a block or a loop, in both directions alike.
- The corner at the level crossing in the west of Uelzen is a little sharper than the limit so far, which is why `onward` allows it now.
- The stops that OpenStreetMap does not have are in `tools/map/source/bus_stops.json`. They are invented.
- New streets and trees move the places at which something happens. One of them was too far from a wide street for the ladder of the fire engine, which therefore takes narrow streets sooner now.
