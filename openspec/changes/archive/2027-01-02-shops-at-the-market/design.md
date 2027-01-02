# Design

## Decisions

- **Shops like the others.** The houses have `shop: 4`, `5` and `6` in `world.json`. So snow, lights at Christmas, villagers who go shopping and the places on the map work without new code.
- **Real houses, chosen by a point.** `town.json` names each shop by its number and a point inside its house. All three have their front to the south, where the player sees it.
- **Bunches are flowers.** Buying a bunch adds five loose flowers to the saved game, as if they had been picked. Binding, showing and merging bouquets stay as they are.
- **Books are kept like gear.** They are bought once and stored beside the tent and the stove, so saving and merging need no new rule.
- **The stalls share shelves.** The fruit stall opens the shelf of the farm shop and the flower stall that of the florist, at the same prices.
