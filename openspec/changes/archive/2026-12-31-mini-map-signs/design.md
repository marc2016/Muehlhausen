# Design

## Context

The server already sends the positions of all players, and `Play` knows the goal of the errand. See proposal.md for the motivation.

## Goals / Non-Goals

**Goals:** both maps show the same signs; drawing only when a sign has moved by a pixel.

**Non-Goals:** names, a legend, signs for finds.

## Decisions

### One list of signs

`MapScene` hands over a list of signs with the position of the player. Both maps draw it with the same function, and neither has to know the connection or the errands.

### The goal is an arrow, a player a dot

The arrow looks like the sign above the door of the goal, so that shape and not only colour tells them apart.

## Risks / Trade-offs

- [Many players close together hide each other] → The player and the goal are drawn last.
