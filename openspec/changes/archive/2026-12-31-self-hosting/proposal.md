# Proposal

Issue: #40

## Why

The owner wants to run the game on a server of their own. So far `compose.yaml` builds the images from the source and listens on the local machine only, and nothing says how to add HTTPS, keep the data or update.

## What Changes

- Add `deploy/compose.yaml`, which runs the published images without the source code, optionally with Caddy for HTTPS.
- Add `deploy/.env.example` with all settings, and `deploy/README.md` with the steps to start, update and back up.

### Assumptions (chosen without asking, easy to change)

- The server runs Docker with Compose. Whether another web server already uses the ports 80 and 443 is not known, so both cases are described.
- The images carry the tag `edge` until there is a release.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `delivery-pipeline`: the images can be run on a server without the source code.

## Impact

- **Code**: only new files in `deploy/` and a link in `README.md`.
- **Systems**: none are touched; the owner runs the commands on the server.
