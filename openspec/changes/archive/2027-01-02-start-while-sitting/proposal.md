# Proposal

Issue: #699
Version: patch

## Why

Whoever leaves the game while sitting on a bench or playing on a playground cannot start it again. The first picture of the character asks the playground for its seat, and the playground was only made later in the start. The error comes back at every start.

## What Changes

- The playground is there before the first picture of the character.
- A browser test leaves the game on a bench and on a swing and starts it again.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `playground`: a game that was left on a piece of the playground starts there again.

## Impact

- **Frontend**: the order in `MapScene.create`, and `e2e/seated.e2e.ts`.
