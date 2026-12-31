# Design

## Context

`drive` gets a direction on the map and steers the vehicle there. The pedals of touch screens are translated into such a direction.

## Goals / Non-Goals

**Goals:** steering with the keys that feels like a wheel in every vehicle; no change for anyone who does not choose it.

**Non-Goals:** tank controls on foot or for the joystick; choosing keys freely.

## Decisions

### `drive` takes a wheel instead of a direction

Gas and turn are given to `drive` and `fly` as they are. A direction cannot say "steer without gas": it would make a rolling vehicle speed up or brake. Everything behind it, such as obstacles, pushing and trailers, is shared by both ways.

### Turn at a calmer rate

A key is held or not, while a direction ends the turn by itself. The wheel therefore turns more slowly than the limit for directions, and the tightest circle of each vehicle still counts.

### Steer the trailer when going backwards

Pushing a trailer by hand folds it up quickly. As with directions, the vehicle steers so that the trailer goes to the chosen side.

## Risks / Trade-offs

- [Light vehicles could be stuck at a wall, because they never go backwards] → With the wheel they roll back slowly.
