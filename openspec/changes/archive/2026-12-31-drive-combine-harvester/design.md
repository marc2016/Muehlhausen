# Design

## Context

Vehicles are models of small cubes, drawn once for each direction. The combine harvester is the largest one so far.

## Goals / Non-Goals

**Goals:** a machine that is clearly large and slow and shows its reel at work.

**Non-Goals:** harvesting, unloading grain, other headers.

## Decisions

### As wide as its header

The machine needs the width of its header, 4.5 metres, everywhere. It fits through the streets, but not through narrow paths. A smaller outline for the rear was rejected, because one rectangle for each vehicle keeps driving simple.

### Four pictures of the reel

The gap between two bars is shown in four steps, like the pedals of the bicycle.

## Risks / Trade-offs

- [Drawing it takes about 20 ms for each new direction] → Each picture is drawn once and kept.
