# Design

## Context

The axe, felled trees and their growing again exist (#150). The server keeps marks and takes one change every 200 milliseconds from each player.

## Goals / Non-Goals

**Goals:** clear many trees quickly, with one button, on a phone as well as with keys.

**Non-Goals:** fuel, wear, sawing hedges, houses or benches, trunks that block the way.

## Decisions

### Holding, and clicking too

Holding T or L2 runs the saw until it is let go. The buttons on a computer screen only know clicks, so a click runs it until the tree or the trunk is through.

### Trees before trunks

If both are within reach, the tree is sawn first. Whoever stays and holds on then saws up the trunk.

### A trunk is a mark of its own

The game sends `trunk` 0.6 seconds after `felled`, so that the server takes both, and before the next tree can be through. `sawdust` at the same place takes the trunk away, as a plant closes its hole. This works for the trees of the map and for planted ones.

### What others see

They only learn that the saw is on, as with every device. Whether it cuts, and thus whether sawdust flies, each game sees from the trees around.

## Risks / Trade-offs

- [An older server closes the connection on the new kinds] → both images are published and updated together.
- [Two players saw up the same trunk at once] → both get wood; it is not worth a lock.
