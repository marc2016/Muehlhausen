# Design

## Context

The game draws houses from code, and the date already decides on lights, snow and fireworks. A player sees only a small part of the village.

## Goals / Non-Goals

**Goals:** he is seen without looking for him, on a computer and on a phone, and each way of delivering is shown on a fitting house.

**Non-Goals:** the same flight for all players, presents that the player can pick up, riding along in the sleigh.

## Decisions

### He flies through the view, not through the village

A flight along a fixed route would nearly always pass outside the view. So a visit starts at the edge of what the player sees, like the rockets of the fireworks. From there on he has a place on the map, so the player can walk along with him or away.

### The roof decides how he delivers

`roofOf` gives the place of the chimney and the size of the roof from the same measures with which the house is drawn, so both always fit together. He lands only where the ridge runs along the street, the roof is as wide as the team and the chimney is seen above the antlers. Among the ways that are possible in view each is equally likely; otherwise large roofs and those without a chimney would hardly ever be chosen.

### He is drawn above the night

His pictures lie above the darkness and are only tinted a little, so that he can be seen at night. His shadow lies below it.

## Risks / Trade-offs

- [A house further in front should cover a sleigh on a roof] → He is always in front; it is rarely noticed.
- [The player goes away during a visit] → He is dropped when he is far outside the view and comes again later.
