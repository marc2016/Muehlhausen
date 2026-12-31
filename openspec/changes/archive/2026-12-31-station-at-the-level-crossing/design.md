# Design

## Context

The place of a train follows from the time alone, and the winter service, the post and the sweeper plan their rounds with the times at which the level crossing is closed.

## Goals / Non-Goals

**Goals:** a train that stops and still is at the same place for all players; nothing else in the village moves.

**Non-Goals:** entering the building, riding on the train.

## Decisions

### The stop is part of the timetable

How far a train has come is a function of the time that now slows down, waits and speeds up again. Its inverse says when the train reaches a place. Everything that used the even speed uses these two, so a stopping train keeps the crossing closed only when it is about to cross.

### The station is added last

It is put on the finished map, after everything that grows by chance, so that no house, tree or garden elsewhere changes. The building is the last in the list, so that all others keep their numbers.

### Platforms are ground

A platform is painted into the ground, with its front face in the gap beside the track. People walk on it without being lifted.

### Gates follow the trains

The gates ask the trains whether the crossing is closed, as the cars do. They stand between the place where cars wait and the tracks, so they never close on a waiting car.

## Risks / Trade-offs

- [The player can drive through a closed gate] → The train pushes vehicles aside as before.
