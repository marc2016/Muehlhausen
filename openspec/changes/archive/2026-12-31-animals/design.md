# Design

## Context

The game draws every picture in code and puts what is near the view into the scene. `GameMap` knows the ground cover, the distance to water and streets, and what blocks the way. See proposal.md for the motivation.

## Goals / Non-Goals

**Goals:** a base for everything that moves by itself, which passers-by (#14) use too; no change to the files of the map.

**Non-Goals:** sounds, feeding, animals shared between players (#4), animals on the road (#6).

## Decisions

### Homes come from the map

Homes are computed when the map opens: herds beside pasture fences that have a meadow next to them, dogs and cats at the front of houses chosen by a fixed hash, frogs at banks. They are therefore the same on every visit. Writing them into `world.json` was rejected: it would add data that follows from what is already there.

### Only what is near the player lives

An animal wakes up when its home comes near the view and is dropped when it is far away. A herd out of sight costs nothing, and zooming out (#8) simply wakes more.

### `Life` hands out the same pictures as the map

`Life.update` moves everything, and `Life.view` returns `Item`s, the pictures with position and foot that `GameMap.view` returns too. The scene does not know about kinds of animals.

### The player is pushed aside

Cows are not entered into the obstacles of the map, because they move. Instead the player is pushed out of their body, unless there is an obstacle. This cannot lock anyone in.

## Risks / Trade-offs

- [Animals walk straight to a goal without searching a way] → One that gets stuck picks a new goal.
