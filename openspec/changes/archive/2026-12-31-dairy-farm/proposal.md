# Dairy farm in detail

Issue: #140

## Why

The dairy farm in the Heerener Straße was a few barns on a sandy yard, and its slurry tank was drawn as a house. The owner wants it rebuilt in more detail and wants to walk into the barn to see the cows.

## What Changes

- The buildings follow the aerial image: slurry tank, two bunker silos, barn with solar panels, long cow barn, farmhouse and a yard of concrete.
- Things of a farm are added by invention: dung heap, bales, feed silos, calf hutches with calves, a dog at its kennel, a sign.
- The cow barn is open. Inside, cows eat, lie and stand, and those at the rails can be petted.

The other farms of the village do not change.

## Capabilities

### Modified Capabilities

- `village-map`: the farm
- `house-interiors`: the cow barn is open
- `animals`: cows in the barn, and calves

## Impact

`tools/map/source/farm.json` holds what was read from the image, and `build_map.py` applies it last, so that nothing else on the map moves. `frontend/src/map/`: `farm.ts`, `stable.ts` and `stableArt.ts` are new. `HouseScene` shows either a home or the barn.
