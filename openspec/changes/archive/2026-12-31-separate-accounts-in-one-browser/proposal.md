# Proposal

Issue: #169

## Why

All tabs of a browser share one session. Whoever signs in with a second account in another tab changes who the first tab is for the server. The first tab goes on saving, and its game would be put together with that of the second account.

## What Changes

- The game names its account when it loads and saves. The server refuses with 403 if another one is signed in.
- The page then loads anew and goes on with the account that is signed in now. The game of the first account stays in the browser.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `saved-games`: a page reads and saves only the game of its own account.

## Impact

- **Code**: `SaveController`, `play/saves.ts`.
- **API**: optional header `Save-Account` on `/api/save`.
