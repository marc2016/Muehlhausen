# Design

## Context

Every animal decides in each picture what to do from where the player stands. The game offers what can be done at a place as buttons, and the key E does the main one. See proposal.md for the motivation.

## Goals / Non-Goals

**Goals:** every pet and cow can really be reached, also on a phone.

**Non-Goals:** taming, feeding, showing other players that someone pets an animal.

## Decisions

### Cats trust someone who stands still

A cat that always flees can never be petted. Making cats as tame as dogs was rejected, because then they would lose what makes them cats. Standing still needs no extra control and works with any input.

### E enters a vehicle first

Where a vehicle and an animal are both within reach, E gets into the vehicle as before, and both buttons are shown.

### The heart is something the animal says

It uses the bubble that animals and passers-by already have, so nothing new has to be drawn or removed, and the ears hear it like a bark.
