# Design

## Context

Every game makes its own animals when their home comes near the view, and moves them itself. Vehicles are told to others by their number. See proposal.md for the motivation.

## Decisions

### Every horse has a number

All games find the same pastures in the same order, so herd and place in the herd give each horse a number. The coat follows from it. A horse is at one place only: on its pasture, with a player, in a trailer or on another meadow. `Horses` is the only one that moves it from one to the other.

### Others hear about the trailer that a player opened last

A trailer is loaded on foot, when no vehicle is told to the others. So the field `horses` stands beside `ride` and names the led horse, one trailer and the numbers of all horses in it. The whole list is sent instead of single steps, so a message that is lost or a player who comes later does no harm. A game takes over only what has changed, so an old list does not undo what somebody else did since.

### A led horse walks where the player walked

It follows the way of the player instead of the shortest one, so it goes through gates and around fences without looking for a way.

### Horses in a trailer are part of its picture

Like the drivers of cars they are drawn from small cubes at the size of the vehicles, so the walls hide them correctly in all directions.

## Risks / Trade-offs

- [A horse in a trailer is on its pasture again after a reload] → So are all vehicles; only where a horse was let go is kept.
- [Two players take the same horse at the same moment] → Each keeps it in their own game until one lets go.
