# Proposal

Issue: #552
Version: minor

## Why

In the north of the village stands a cowshed of 55 by 39 metres, which the game drew as a plain hall that stays closed. The owner wants players to walk into it from both sides.

## What Changes

- The hall looks like the aerial image: a dark roof in the back, a red one with solar panels in front. Cows look out of a long opening in its front.
- It has a gate in the west and one in the east, where the image shows the yards. One walks in on one side, through a long alley between the cows, and out on the other side.
- Inside, cows eat along both sides of the alley and can be petted, fed and milked as at the dairy farm. Others lie in the straw, and calves have a pen of their own.
- Calf hutches, feed silos and bales stand in the yards. "Großer Kuhstall" is a place for the navigation.

### Assumptions (not confirmed by the owner)

- There is no photo of it, so the front, the open bays at the gates and the inside are invented.
- Its cows give milk every day like those of the dairy farm, so there is more milk to be had in the village.
- It is always open. Vehicles stay outside; one can only park in the bays.

## Capabilities

### New Capabilities

- `large-cowshed`: the cowshed with two gates and what is in it.

### Modified Capabilities

- `farm-animals`: the cows of both cowsheds give milk.

## Impact

- **Map**: `tools/map/cow_hall.py` and `source/cow_hall.json`, applied after the barn for machines. No building gets another number.
- **Frontend**: `map/byre.ts` (outside), `CowHall` in `map/stable.ts` and `map/cowHallArt.ts` (inside), with hooks in `map.ts`, `MapScene` and `HouseScene`.
- **Backend**: none.
