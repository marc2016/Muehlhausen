# Gardens behind the houses

Issue: #47, #48

## Why

Every building was drawn with its door to the south. Where the street lies in the north, garages and parked cars stood in the back gardens, with paths that led around the houses. The player who lives there noticed it south of Heggeweg, and that the circle at its end is not round. The aerial images confirm both.

## What Changes

- Houses and garages know on which side their street is. Where it is the north, drive, car and front path lead there.
- The side that one sees then faces the garden: a glass door with a terrace instead of a front door, a small window instead of the gate.
- These gardens get borders, beds, sheds, greenhouses, compost, play equipment and fruit trees.
- The end of Heggeweg is a round turning circle with a planted island.

## Capabilities

### Modified Capabilities

- `village-map`: side of drives and gardens, turning circles

## Impact

`tools/map/build_map.py` and its tests, `frontend/public/map/`, `frontend/src/map/`.
