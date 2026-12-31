# Proposal

Issue: #272

## Why

The owner asked for plain trailers without a cover that can be hitched to cars, and into which "any things" can be loaded. So far cars pull only the horse trailers, and what the player owns is seen nowhere but in the bag.

## What Changes

- Three open trailers stand behind cars in the street near the start: a small one of sheet metal, a large flat one, and a low one with a ramp. The owner saw pictures of all three and chose to have them all.
- Cars except the sports car and the convertible pull all three, tractors too. The horse trailers still need an off-roader, a pickup or a tractor.
- The player loads firewood, food, pumpkins and presents from the bag into the first two and back. What is loaded is seen in the trailer.
- A go-kart, or two bicycles or skateboards, go up the ramp of the third one, along on the drive, and down again.
- Other players see what is in the trailers and on them.

### Assumptions (not yet confirmed by the owner)

- The small trailer takes 30 pieces, the large one 60. A tap moves up to five of a kind, a button moves everything.
- What a player loads stays theirs: others see it and can pull it away, but only its owner can take it out.
- Flowers, finds and devices stay in the bag.
- A load does not make the car slower.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `vehicles`: open trailers, and more cars that pull trailers.
- `multiplayer`: others see what is loaded.
- `saved-games`: what is in the trailers is kept.

## Impact

- **Frontend**: new `vehicles/opentrailer.ts`, `vehicles/freight.ts`, `play/freight.ts` and `play/hold.ts`; small additions to the fleet, the messages and the saved game.
- **Backend**: the village passes on one more field, `freight`.
