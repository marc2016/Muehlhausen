# Proposal

Issue: #536
Version: minor

## Why

The owner wants more Christmas decoration in the village, and decoration that suits the whole winter. After Epiphany the village looked bare. Out of twelve proposals, shown as pictures, the owner chose all.

## What Changes

- At Christmas, from 1 December to 6 January: reindeer and sleighs of light in gardens, arches of light over seven streets, a Christmas pyramid that turns in Uelzen, a crib beside the Christmas tree, dolls of Father Christmas and large stars on the walls of houses, and nutcrackers, presents and candy canes in front of shops and inns.
- All winter, with and without snow: fires with seats and log torches, candle lanterns, sledges and skis beside the front doors, firewood, a snowflake on the street lamps once the Christmas stars are gone, trees wound with lights, tubs of fir green, wreaths and feeders for the tits.
- Only while snow lies: snowmen, igloos, icicles and lights of ice.
- Mühlhausen and Uelzen both get their share, in the same places for all players.

### Assumptions (not yet confirmed by the owner)

- Winter decoration stays until the end of February, as long as the winter of the game.
- Which share of the houses has what, and the streets with arches.
- The fires only look nice; one cannot cook at them.

## Capabilities

### Modified Capabilities

- `village-map`: more decoration at Christmas, and decoration through the winter.

## Impact

- **Code**: new `winterArt.ts` (pictures) and `winterDecor.ts` (what, when and where) in `frontend/src/map/`; hooks in `map.ts` and `houses.ts`. Map data and server stay as they are.
