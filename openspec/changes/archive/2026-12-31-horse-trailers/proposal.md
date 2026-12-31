# Proposal

Issue: #262

## Why

The owner asked for a horse trailer. The horses so far only stand on their pastures; with a trailer they can come along through the village and to other meadows.

## What Changes

- Three horse trailers stand on the farm beside the horses near the start: a closed one and one of wood without a roof, for two horses each, and a large one for four. The owner saw pictures of all three and chose to have them all.
- Off-roaders and pickups can pull trailers, but only the two small horse trailers. Tractors pull all of them.
- The player leads a horse on a rein, loads it into a trailer whose ramp comes down by itself, drives it around and lets it out again.
- A horse that is let go on a meadow stays there, also after the game is loaded again. Elsewhere it goes back to its own pasture.
- Other players see the horse that somebody leads and the horses in a trailer.

### Assumptions (not yet confirmed by the owner)

- The key E leads a horse, as in the pictures; petting a horse is on the key F and stays a button.
- With horses behind it a vehicle is a fifth slower.
- Horses cannot be ridden, and cows cannot be led.
- Where a player puts a horse counts for that player's saved game only; others see it there while both play.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `vehicles`: horse trailers, and cars that pull them.
- `animals`: horses can be led to other meadows.
- `multiplayer`: others see led and loaded horses.
- `saved-games`: where horses were taken is kept.

## Impact

- **Frontend**: new `map/horses.ts` and `vehicles/horsetrailer.ts`; small additions to the fleet, the animals, the messages and the saved game.
- **Backend**: the village passes on one more field, `horses`.
