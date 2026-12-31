# Design

## Context

Vehicles are told to others by their number and are back in their places after a reload. The bag belongs to the saved game of a player. See proposal.md for the motivation.

## Decisions

### A load belongs to the player, not to the trailer

Every game keeps trailers for itself, so a load that anybody could take would be there twice or lost. The things are counted in the saved game of who loaded them, by the kind of trailer, of which there is one each. Others get only a list of piles to draw. So nothing is doubled, whoever pulls the trailer.

### Vehicles on the ramp trailer belong to nobody

They are ordinary vehicles, so the trailer is told like the one for horses: its number and the numbers of all vehicles on it, by the player who pulls it or changed it last. A game takes over only what has changed.

### The load is part of the picture of the trailer

Like horses and drivers it is made of small cubes together with the trailer, so that its walls hide it correctly in all directions. A pile stands for several pieces, and each kind gets a place before any gets a second one, which keeps the number of pictures small.

### Loading goes before getting in only if it is meant

The key E loads when the trailer is closer than the car in front of it. What was just let down is not offered for loading again until the player rides it or walks away.

## Risks / Trade-offs

- [Vehicles on the trailer are back in their places after a reload] → So are all vehicles.
- [Two devices load the last piece at the same moment] → It can be there twice, as with other things that are counted.
