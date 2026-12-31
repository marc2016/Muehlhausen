# Proposal

Issue: #390

## Why

Only grown-ups live in the village. Marc wants children there, and wants players to be able to build a child as their figure: like the others, only smaller.

## What Changes

- Children walk through the village by day among the passers-by, dressed for the season and the weather.
- The avatar builder has a new choice, "Alter": grown-up or child.
- Children are drawn by the same code as grown-ups, so all clothes and haircuts fit them; only beards are left out.
- On wheels, in the water, under an umbrella and with something in hand a child looks like a child too.
- A player whose figure is a child does not drink beer.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `avatars`: the age of the figure.
- `passers-by`: children.

## Impact

- **Code**: `frontend/src/map/` (`art.ts`, `children.ts`, `passers.ts`, `life.ts`, `swim.ts`, `umbrella.ts`), `frontend/src/avatar/`, `frontend/src/gear/`, `frontend/src/vehicles/`
- **Server**: none; it keeps numbers and does not know what they stand for.
