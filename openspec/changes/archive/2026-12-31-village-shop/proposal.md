# Proposal

Issue: #132

## Why

The owner wants to buy food in a village shop, walk around in it between shelves, and prepare the food later while camping. From picture proposals he chose the small shop with a bakery counter, and paying with Taler that are earned in the game.

## What Changes

- The house at Bruchstraße 1, where the real shop was, becomes the village shop: shop windows, an awning, a sign, crates and a board on a paved forecourt. It can be entered.
- Inside there are a bakery counter with a till, a fridge, shelves with groceries, sweets and camping gear, and crates with fruit and vegetables. At each of them the player sees what it holds and buys it.
- Players have Taler: 10 for an errand, 2 for a find, 1 for a deposit bottle. Every day 20 bottles lie in the village.
- Food goes into the pantry. The tent and the camping stove are bought once and kept; until now everybody had them, and pitching a tent filled the pantry.

### Assumptions (not yet confirmed by the owner)

- The sign says only "Dorfladen"; the family name would need the family's consent, because the game is public. The shopkeeper is made up.
- The prices, the shop being always open, and no tobacco.
- Errands and finds from before the shop count too.

## Capabilities

### New Capabilities

- `village-shop`: the shop, its goods, and the Taler.

### Modified Capabilities

- `finds`: the bag shows the Taler.
- `cooking`: food comes from the shop, not from pitching a tent.
- `camping`: a tent has to be bought, and a camp without a stove has an empty table.

## Impact

- **Map**: `tools/map/build_map.py` marks the building and adds two things; `world.json` and `walks.png` are rebuilt.
- **Code**: new `map/shop.ts`, `play/goods.ts`, `play/shop.ts`; `HouseScene.ts`, `MapScene.ts`, `houses.ts`, the bag, `camp/`, and an optional field `shop` in the saved game.
- **Server**: an optional field `bare` of a camp in the messages.
