# Design

## Context

Vehicles move on the ground, stop at obstacles and are one picture each. A helicopter does neither.

## Goals / Non-Goals

**Goals:** flying that is easy with keys and on a phone, and that never leaves a player on a roof.

**Non-Goals:** missions, passengers, several heights, wind, damage.

## Decisions

### One height, and a place on the ground below

The position of a helicopter stays its place on the ground, so camera, street names and other players need no change. It is drawn higher than that, above everything else, and its shadow lies apart from it.

### Landing checks the whole ground below

A vehicle that drives only has to look at its edge, because it comes from free ground. A helicopter comes from above, so all of the ground below its rotor is checked. Without room the button says so, and a helicopter that has begun to land climbs again.

### The rotor is a picture of its own

A picture of the whole helicopter for each step of the rotor and each direction would be slow to draw. The rotor looks the same after a quarter turn, so eight pictures are enough for both helicopters.

### Without a pilot it goes back to its pad

If a player leaves the game in the air, the helicopter could stand on a roof out of reach. It goes back to its pad in every game.

## Risks / Trade-offs

- [Pushing a direction by accident takes off] → Only after the direction was let go once since getting in or landing.
