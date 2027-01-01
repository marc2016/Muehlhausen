# Proposal

Issue: #518, #519
Version: patch

## Why

Marc wants to look at the map together with Claude while they talk: move it, tap a cross in the middle, and Claude knows the place at once. The preview is a whole game, and its coordinates have to be read out.

Painting the whole map in summer for that showed a bug: bushes west of the origin find no colour for their flowers, and drawing stops.

## What Changes

- A page with only the map, without cars and people, built from the code of the game: `frontend/viewer/`. It is an artifact, not part of the game or its images.
- A cross in the middle with its coordinates and street. Tapping it keeps a numbered point, with a short text if wanted.
- The points and what is in view are in the database of the artifact, where Claude reads them. Claude can also show a place there.
- Bushes in Uelzen have flowers in spring and summer.

### Assumptions (not yet confirmed by the owner)

- The map shows the summer, so that no snow hides the ground.

## Capabilities

### New Capabilities

- `map-viewer`: looking at the map together.

## Impact

- **Game**: one line in `map.ts`. The version goes up by a patch, because nothing new comes into the game.
- **New**: `frontend/viewer/`, `frontend/src/viewer/`, `vite.viewer.config.ts`.
