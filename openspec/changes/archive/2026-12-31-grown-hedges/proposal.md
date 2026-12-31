# Grown hedges

Issue: #100

## Why

Hedges were drawn from equal pieces of one and a half metres, each with its own dark outline. Many looked like a row of blocks.

## What Changes

- The leaves of a hedge are laid out along its whole line. The pieces that stand on the map are cut out of it, so that the player can still walk before and behind it.
- Hedges whose ends meet are one plant.
- There are five kinds: hornbeam, privet, yew, cherry laurel and flowering shrubs, each with its own height, unevenness and colours for the seasons.
- Snow lies on the top, and hedges cast a soft shade.

Where hedges stand and where one can walk does not change. Which kind grows where is invented.

## Capabilities

### Modified Capabilities

- `village-map`: the look of hedges

## Impact

`frontend/src/map/`: `hedges.ts` is new, `map.ts` uses it, and the old hedge leaves `houses.ts`.
