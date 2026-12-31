# Design

## Context

The server keeps marks, such as felled trees, and tells all games their age. The map has the line of each stream in the direction of the water.

## Goals / Non-Goals

**Goals:** all players see the same toys in the same places, with one message per toy.

**Non-Goals:** steering, toys that push each other, fetching them out again.

## Decisions

### A toy is a mark

Only the place and the time of the start are sent. Where the toy is now follows from its age, so nothing has to be kept in step, and whoever joins later sees it in the right place. All chance comes from the place of the start, which each game knows. The game adds a little chance to that place, or toys from one spot would all take the same way.

### Lanes

Every two metres of the course a toy has a lane: the one of nine that is deep enough, free of stones and closest to what its chance wishes. Between two of them it moves over gently. A lane depends on nothing but the map and the toy.

### The race

Everything follows from the marks as well: the first toy above the start opens a race, and all that come within 20 seconds belong to it. The time that each needs is computed when it enters, so all games agree on the winner. Two games may only disagree about a toy that comes in the very moment of the start.
