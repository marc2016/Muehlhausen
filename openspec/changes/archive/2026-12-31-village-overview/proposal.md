# Proposal

Issue: #52

## Why

The mini map shows only the surroundings and is small, above all on a phone. The owner wants to make it large.

## What Changes

- A tap on the mini map opens a map of the whole village; a button or the Escape key closes it.
- The large map marks the player and names the street at the place that is touched.
- The mini map shows two arrows in its corner, so that it is seen to open.

### Assumptions (not yet confirmed by the owner)

- "Large" means opening a map on demand, not a mini map that is always larger.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `mini-map`: it becomes a button, so a touch on it no longer makes the character walk.

## Impact

- **Code**: adds `frontend/src/map/village.ts`; small changes to `hud.ts`, `minimap.ts` and `style.css`.
