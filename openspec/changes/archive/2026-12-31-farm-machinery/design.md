# Design

## Context

The ground is drawn from the map files once and does not change. Vehicles are models of small cubes, and a trailer follows the tractor on its drawbar.

## Goals / Non-Goals

**Goals:** every machine looks and works differently, on any field of the map.

**Non-Goals:** growth, harvest as goods, money, saved fields.

## Decisions

### Squares of a quarter of a metre over the map

Each square keeps its soil, what lies on it and the direction of the rows for both. Only parts of the map that were worked on take memory. Pictures of these parts lie over the ground, and only what changed is drawn again. Changing the ground pictures themselves was rejected: they are drawn slowly, with many layers.

### One table of rules

A function takes the job, the state of a square and the land from the map, and returns the new state or nothing. So the order of work follows by itself: corn is reaped before the straw is pressed and before anything is sown.

### An implement is a trailer

Hitching, steering and obstacles stay as they are. A machine may have a second size for work. Wide ones are folded on the road and unfold only where there is room.

### Every game computes the traces itself

A ride says only whether the machine works. The other games draw the same traces from its way. Sending or storing the fields was left out, because it needs its own place on the server.

## Risks / Trade-offs

- [Someone who joins later does not see earlier work] → Named as an assumption; can be stored on the server later.
- [Bales in the way] → They do not block anyone; vehicles push them aside.
