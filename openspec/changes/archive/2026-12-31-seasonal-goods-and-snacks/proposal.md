# Proposal

Issue: #203, #211

## Why

The owner wants the village shop to sell what fits the time of the year, and food that can be taken in the hand and eaten. Until now the shop always had the same goods, and food could only be cooked at a camp.

## What Changes

- A table near the door of the shop holds the goods of the season: rockets around New Year, presents before Christmas, Easter eggs in Lent and at Easter, pumpkins in October. So that it is never empty, there are also gingerbread, doughnuts, strawberries and plums.
- Food that needs no cooking can be taken in the hand from the bag and eaten or drunk anywhere outdoors. It gives back the breath for sprinting.
- A present is opened in the bag and holds sweets. A pumpkin is a lantern that can be lit.
- The game greets at Easter and Halloween.

### Assumptions (not yet confirmed by the owner)

- The days, the prices, and the goods between the festivals.
- A snack makes sprinting easier for 30 seconds, a cooked dish for two minutes.

## Capabilities

### New Capabilities

- `snacks`: food, drinks and pumpkins in the hand.

### Modified Capabilities

- `village-shop`: goods of the season.

## Impact

- **Code**: `play/goods.ts`, `play/pantry.ts`, the shop and the bag, new `gear/held.ts`; `calendar.ts` knows Easter. The rockets come from #208.
- **Saved game**: an optional part `supplies`; `device` may also name food.
- **Server**: none. Messages name food by numbers from 50 on in the field of the device in hand.
