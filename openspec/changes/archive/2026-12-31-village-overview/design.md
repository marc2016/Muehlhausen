# Design

## Context

The mini map already draws the whole village once, with one pixel for two metres, and shows a part of it.

## Goals / Non-Goals

**Goals:** easy to find and to use with a finger.

**Non-Goals:** zooming inside the large map; teleporting (#37), which builds on it.

## Decisions

### The mini map is the button

On a phone held sideways there is no room for another button. The price is that nobody can start walking on the mini map; the rest of the screen is left for that. Telling a tap from a drag was rejected, because a short drag to walk would then open the map by accident.

### Above the game, not a scene of its own

The large map is HTML like the other displays, so the game runs on below it and others still see the player. It keeps keys and touches from the game.

## Risks / Trade-offs

- [On small phones one pixel of the screen is about four metres] → The street name follows the finger, so the right place is found by sliding.
