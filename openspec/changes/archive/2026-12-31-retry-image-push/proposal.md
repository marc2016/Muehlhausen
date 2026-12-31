# Proposal

Issue: #61

## Why

Two runs of `main` did not publish their images: ghcr.io refused the manifest, once with "denied" and once with "blob unknown to registry" for layers it already holds.

## What Changes

- The CI pushes each image up to five times, with a growing pause, before it fails.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `delivery-pipeline`: a push is tried again.

## Impact

- **Code**: `scripts/push-image.sh` and the two push steps in `ci.yml`.
