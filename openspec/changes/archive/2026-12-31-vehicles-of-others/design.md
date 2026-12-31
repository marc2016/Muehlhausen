# Design

## Context

The server passes on positions and knows no map. All games park the same vehicles in the same order. See proposal.md for the motivation.

## Goals / Non-Goals

**Goals:** the vehicle another player took is the one that moves, not a copy beside it.

**Non-Goals:** a server that owns the vehicles, collisions between players.

## Decisions

### Vehicles are numbers

A message names a vehicle by its place in the list of parked vehicles, which is the same in every game. So kind and colour need not be sent, and the parked vehicle does not stay behind as a second one. A number that a game does not know, after an update, is ignored; that player is then shown on foot.

### The own vehicle wins

When two players take the same vehicle at the same moment, each keeps it in their own game and sees the other on foot. Asking the server first would delay every start.

### The trailer needs only its direction

Its place follows from the hitch, so that both never come apart.

## Risks / Trade-offs

- [Games with different lists of vehicles show the wrong one] → Only until the page is loaded again after an update.
