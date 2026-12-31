# Proposal

Issue: #368

## Why

The owner wants to buy a hot cocoa at the frozen lake. The hut at the jetty has worn the sign "Heißer Kakao" in winter from the start, but nobody could buy anything there.

## What Changes

- While the lake is frozen, a seller stands in the hut, and the player can buy hot cocoa at its counter for Taler.
- The cup goes straight into the hand and is drunk like other drinks.
- The hut is on the list of places in winter, so that the player can be led there.

### Assumptions (not yet confirmed by the owner)

- A hot cocoa costs 2 Taler.
- It does the same as other snacks: sprinting is easier for 30 seconds. It does not go cold.

## Capabilities

### Modified Capabilities

- `village-shop`: the hut at the lake.
- `navigation`: the hut as a place in winter.

## Impact

- **Code**: `play/goods.ts`, `play/pantry.ts`, `play/play.ts`, `map/map.ts`, `map/lake.ts`, `MapScene.ts`, `navigation/places.ts`.
- **Saved game**: the pantry may hold `hotCocoa`.
- **Server**: none.
