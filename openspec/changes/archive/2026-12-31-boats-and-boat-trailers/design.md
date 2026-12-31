# Design

## Context

Vehicles are numbered models of small cubes that move over a `Ground`, which says what is blocked. Open trailers (#272) already carry other vehicles, animate the way up and down and tell the others. See proposal.md for the motivation.

## Decisions

### A boat is a vehicle on another ground

`Fleet` drives boats with the same `drive`, but gives them a ground on which only open water is free. So steering, pedals, riding along, messages and drawing need no second version. The alternative, a class of its own for boats, would have to repeat all of them.

### Boat trailers are decks

A boat trailer uses the deck of the open trailers: `stowed` holds the boat, the way up and down is animated there and the message `freight` names it. Only the test of what fits and the place where the boat goes differ. The server needs no change.

### Launching looks for water behind the trailer

The boat goes to the nearest place straight behind the trailer where all of it floats. This does not need to know where the ramp is, and it also works if the ramp is changed later.

### The hull is drawn twice

On the water a model ends at the waterline. On a trailer the whole hull is seen, and the sail is down. Both come from one function per boat.

### Winter moves the boats, not the players

When the lake freezes, each boat that is not on a trailer goes to a fixed place on land and is drawn with a cover. When it thaws, it is back at the jetty. As the season is the same for everybody, no message is needed.

## Risks / Trade-offs

- [A game that is loaded while the player was far out would put them into the water] → While in a boat the game keeps the place where the player got in.
- [Two players launch the same boat] → As with other decks, the message that changes last counts.
