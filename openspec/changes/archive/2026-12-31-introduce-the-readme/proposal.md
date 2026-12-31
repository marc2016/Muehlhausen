# Proposal

Issue: #136

## Why

The README explains the setup, but whoever opens the repository does not see what the game looks like, what one can do in it, or how to install it on a server without following a link.

## What Changes

- The README opens with the logo, pictures from the game, what players can do and the keys.
- The installation with `deploy/install.sh`, and the scripts to update, back up and restore, get a section near the top.
- The technical reference (development, images, accounts) stays below, unchanged.
- The pictures are in `docs/images/` and are taken from the game on `main`.

Only what is on `main` is described; features in open pull requests are not.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. Only documentation changes, so the specs are skipped.

## Impact

- **Documentation**: `README.md`, `docs/images/`. No code changes.
