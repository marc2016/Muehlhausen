# Design

## Context

`world.json` has the centre lines of all named streets; lines that meet share a point. The map knows for each place how far the edge of the street is and whether there is a pavement. The change `animals` adds `Life`, which moves what lives near the view. See proposal.md for the motivation.

## Goals / Non-Goals

**Goals:** a street that looks used, at little cost.

**Non-Goals:** daily routines, conversations, reacting to cars (needs #6).

## Decisions

### Streets are the net of ways

The centre lines form one connected net. A passer-by goes from point to point, chooses a way at each junction and only turns back at a dead end or where the houses end. The place to walk is searched to the right of the centre line: the middle of the pavement, or the edge of the asphalt where there is none. Finding ways over the pixels of the pavement was rejected as far too much work for people who have no destination.

### A few people around the player

A handful of people live near the player instead of a population for the whole village: fifteen kilometres of streets would need hundreds to look used. New ones start outside the view.

### They walk like the player

Passers-by use the same `walk` as the player and slide along lamps and parked cars. One who gets stuck heads for the next point, and turns back if that does not help.

## Risks / Trade-offs

- [People ignore cars] → Follows as its own issue once cars can be driven (#6).
