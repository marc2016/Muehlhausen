# Proposal

Issue: #678
Version: patch

## Why

Marc looks at the map from above to check what was built. Whatever changes by itself is missing there: the new fountain in front of the town hall of Unna, traffic lights and springs. The game draws those on its own, above the pictures it shares with the map page.

## What Changes

- The map page shows them too, standing still.

## Impact

- `frontend/src/viewer/`, and a choice in `paint.ts` and `standing.ts` that the game does not use.
