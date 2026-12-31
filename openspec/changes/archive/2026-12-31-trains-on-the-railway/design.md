# Design

## Context

`world.json` has both tracks as lines from OpenStreetMap, each in its direction of travel on the right-hand track, and the span of the railway bridge. Vehicles are models of small cubes drawn in 32 directions.

## Goals / Non-Goals

**Goals:** trains that all players see at the same place, on the rails also in the curves.

**Non-Goals:** a station, passengers who get on, gates at the level crossing.

## Decisions

### The clock is the timetable

The place of a train follows from the time alone. So all players see the same trains without a word from the server. A train therefore cannot brake for anyone; what is in its way moves instead.

### Each wagon stands on its own two bogies

A wagon points from its rear bogie to its front one, so that a train bends in the curves.

### Finer directions than other vehicles

With 32 directions the ends of a wagon would be up to 6 units beside the rails. Trains use 256. Only the few directions of the line occur; the pictures used last are kept, and pictures are trimmed to what is drawn to save memory.

### Above the bridge

The deck of the bridge is drawn above people and cars. A wagon that touches it is drawn above the deck. Whoever is on the street below is not pushed.

### Pushed aside, not run over

Just in front of the train, people and vehicles are moved to the nearer side where there is room. A tractor and its trailer move together. Vehicles of other players are left to their own games.

## Risks / Trade-offs

- [Clocks of two computers differ] → The trains are then apart by the same time, which nobody notices.
- [Drawing a new wagon takes some milliseconds] → Pictures are drawn before a wagon comes into view, at most one per frame.
