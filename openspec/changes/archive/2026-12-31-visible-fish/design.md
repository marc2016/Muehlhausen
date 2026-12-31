# Design

## Context

Insects are painted as a few points and not as pictures, see `insects.ts`. The light on the streams is painted between the ground and everything else. Fishing is a waiting time in `gear.ts` that ends in a random kind.

## Goals / Non-Goals

**Goals:** fish that one notices only when looking at the water, and a catch that is the fish one saw.

**Non-Goals:** buying rods, sizes and weights of fish, fish that all players share.

## Decisions

### Points instead of pictures

A fish turns in all directions and bends its body. It is painted as a row of narrow pieces along its back, in the layer of the light on the water, so bridges, plants and the night lie above it. From far away it is not painted.

### Where they live

Every square of five metres may hold a small shoal, always at the same place. Fish are made when their square comes near the view and dropped when it is far away. Water further than four metres from the middle of a stream is a pond, as for the painter of the ground.

### The fish at the float

`Gear` keeps the time and asks the water for a fish when the line is cast. The nearest one within nine metres comes. If none is there, one rises from below, so that the line never waits in vain. Sometimes it is still a boot.
