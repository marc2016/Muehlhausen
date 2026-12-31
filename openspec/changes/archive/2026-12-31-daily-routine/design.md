# Design

## Context

Each player sees passers-by of their own, who exist only near the view. They walk along the net of streets, and only one of them looks for a way in each frame.

## Goals / Non-Goals

**Goals:** people who are out for a reason, at times that make sense, without slowing down the game.

**Non-Goals:** the same people for all players; villagers who live on while no player is near; children, who are a change of their own; the groups at the New Year's fireworks (#388).

## Decisions

### A table of the day

One table each for weekdays, Saturdays and Sundays says from which hour on how many people are out, for what, and how many cars drive. It is pure and easy to change. Holidays are those of North Rhine-Westphalia.

### Two ways to appear

Somebody comes out of a door, also in view, or is already on the way and enters the picture at its edge. The second one keeps streets lively that have few doors.

### The way along the streets, then to the door

The shortest way over the net of streets is found in well under a millisecond. Only the next twenty metres are looked for on the fine grid, as before. The way between a door and the street is looked for once and kept, since the shop and some houses are far from their street.

### Whoever cannot go on gives up

If something blocks the way for five seconds, the person forgets the reason and walks on along the streets, as all did before. At night they are sent home again.

## Risks / Trade-offs

- [Looking for the way from a door for the first time takes longer] → At most one in each frame, and each door only once.
- [At night the village is empty] → That is what the owner asked for. Whoever needs help with a car still gets it.
