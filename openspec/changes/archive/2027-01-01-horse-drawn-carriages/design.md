# Design

## Context

Vehicles are models of small cubes, drawn in 32 directions. Drawing one takes a phone several frames. See proposal.md for the motivation.

## Decisions

### Carriage, pole and horses are pictures of their own

A model with trotting horses would need four pictures of the whole in each direction. Apart, only the small pictures of a horse change, and all carriages share them. The layers are ordered from far to near: the carriage is in front of its horses when it goes away from the viewer, and the pole is between the two horses.

### All parts turn at once

New pictures are drawn when there is time. So that horses and carriage never point to different directions, the old ones stay until all new ones are ready.

### People on a carriage are figures

They are drawn like riders of bicycles, without a helmet. A model can now have a second figure for whoever rides along.

### The carriage does not bend

Horses and carriage are one vehicle for driving and for what is in its way. A carriage that bends would be a vehicle with a trailer that cannot be unhitched, and the driver would sit in the trailer.

## Risks / Trade-offs

- [A carriage with two horses is longer than a bus and needs room to turn] → The small one turns in narrow places.
