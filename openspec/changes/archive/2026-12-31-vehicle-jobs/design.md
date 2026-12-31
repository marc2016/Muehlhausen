# Design

## Context

Vehicles, navigation, the button for what can be done here and the saved game are there. The street sweeper (#236) and the parcel van (#239) need jobs as well, and the to-do list (#238) shows what there is to do.

## Goals / Non-Goals

**Goals:** one way to offer, take on, cancel and pay jobs for all vehicles; first jobs for the fire brigade and the police.

**Non-Goals:** jobs that several players do together, jobs for farm machinery.

## Decisions

### A trade gives jobs, and a job only answers questions

A trade names its vehicles and returns the next job for a place. A job says what it is, where it leads and whether it is open, done or gone. `Jobs` asks every frame, so a job that solves itself needs to report nothing. What a job shows in the village and what can be done on foot are optional parts of it.

### The offer is found before the player takes it on

So the button can say what the job is. Nothing of it is to be seen in the village until then. The offer is replaced after some time, because the player has moved on.

### Places come from the map

Trees, lawns beside streets and front doors are looked up in the map within 600 metres, on foot reachable from the street and close to a road for cars. A new map needs no new list.

### A job goes on without the vehicle

The cat, the fire and the doors are reached on foot. The ladder and the hose only work with a fire engine nearby, so the vehicle still matters.

### Counts, not coins, are saved

As with errands, the saved game holds how many jobs of each trade were done, and the balance follows from that. Two copies of a game are put together by the rule for counts.

## Risks / Trade-offs

- [No suitable place is found nearby] → The trade tries its other jobs; if none fits, no button is shown and it is tried again later.
