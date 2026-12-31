# Design

## Context

The server passes on where a player is and which way they face; a saved game holds the place only.

## Goals / Non-Goals

**Goals:** sitting works alone and together, on a computer and on a phone.

**Non-Goals:** passers-by who sit down, lying on loungers, other seats.

## Decisions

### The place says that someone sits

Each bench has two seats at fixed points that nobody can reach by walking, because the bench is an obstacle over its whole width. A figure at such a point sits. So neither the messages nor the saved games change, and whoever loads the game on a bench still sits there. The alternative, a field of its own, would need a change of the server for the same result.

### Key and finger have to be let go first

Whoever sits down while walking would get up again at once. Walking therefore only counts after it has stopped once.

## Risks / Trade-offs

- [Two players take the same seat at the same moment, or one loads a game on a seat that is taken] → Both sit on it until one gets up; nothing breaks.
- [Next to a vehicle E gets in instead of sitting down] → The buttons offer both.
