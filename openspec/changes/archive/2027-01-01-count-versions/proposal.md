# Proposal

Issue: #484, #446, #217
Version: minor

## Why

The title screen shows a version, but every build of `main` calls itself `0.0.0-dev`. Nobody can tell which state runs on a server. Marc wants a version number that counts up from 1.0.0.

## What Changes

- Every pull request merged to `main` raises the version. Fixes raise the last number, new content the middle one, very large rebuilds the first. Marc agreed to this scheme.
- A proposal says which number it raises, as `Version: patch`, `minor` or `major`. CI checks that it does.
- CI counts the version from the history and builds it into both images. The merge of this change is 1.0.0.
- The check of a pull request compares with the newest `main` and no longer blames it for changes that others merged meanwhile (#446, #217). Otherwise it would also miss the version step in changes that are not its own.

### Assumptions (not yet confirmed by the owner)

- The number goes up with every merge, also when it changes only tools or documentation.
- The title screen and the admin area, which show the version already, are the right places for it.

## Capabilities

### Modified Capabilities

- `delivery-pipeline`: how the version is counted and shown.

## Impact

- **CI**: `ci.yml`, `openspec.yml`, `scripts/version.sh`, `scripts/check-openspec-issues.sh`.
- **Game and server**: no change in the code; both already show the version they are built with.
- **Images**: the tags stay `edge` and `sha-<commit>`, so `update.sh` works as before.
