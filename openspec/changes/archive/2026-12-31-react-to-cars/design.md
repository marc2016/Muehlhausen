# Design

## Context

`Life` moves all creatures near the view, and `Fleet` moves the car that the player drives. See proposal.md for the motivation.

## Goals / Non-Goals

**Goals:** nobody is driven through, and driving stays fluent.

**Non-Goals:** injuries, traffic rules, cars of other players.

## Decisions

### Creatures look ahead

Each creature works out where it is in the lane of the car, up to 0.8 seconds ahead. In the lane it leaps to the nearer side, close beside it it waits. A creature as an obstacle for the car was rejected as the only means: the car would bump along people as along a fence.

### The car stops as a last resort

`Life` sets the speed of the car to zero when someone who takes up room is right at its front. Someone whom a turning car touches with its side is pushed aside. Only the direction of travel counts, so that it can always drive back.

## Risks / Trade-offs

- [A small animal that cannot get away is not in the car's way] → Cats, dogs and frogs do not stop a car; they nearly always have room to leap.
