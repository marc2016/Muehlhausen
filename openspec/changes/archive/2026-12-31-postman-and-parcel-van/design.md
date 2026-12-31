# Design

## Context

The streets are centre lines from OpenStreetMap. Trains already follow from the time alone, passers-by live only in the game of each player.

## Goals / Non-Goals

**Goals:** a post that all players see at the same place, that reaches real doors, and that nobody can be run over by.

**Non-Goals:** post for the player, a post office, driving the van.

## Decisions

### The clock is the timetable, but one may be late

The place follows from the time alone, as for the trains. Unlike a train a van can be held up: then its own clock stands still in this game, and runs faster afterwards until it has caught up. Out of view it is always on time.

### One closed round

The round passes every street with houses at least once. Junctions where an odd number of streets meets are joined in pairs by the shortest way (route inspection), so that few streets are driven twice. The round is 12 km long; the van needs about 19 minutes, the postman 28. They go in opposite directions.

### Only doors with a free way

A house gets post if the straight way from the lane to its front door is free, about 140 houses. So couriers never walk through hedges and need no search for a way.

### Couriers are creatures

They live with the passers-by, so they leap out of the way of cars, too, and then walk back to where the timetable wants them.

## Risks / Trade-offs

- [The round is worked out when the map opens, in about 0.1 s] → Once per game, less than one loaded picture.
- [Changes to the map change the round] → Players with different versions of the game would see different places; a new version reaches all of them.
