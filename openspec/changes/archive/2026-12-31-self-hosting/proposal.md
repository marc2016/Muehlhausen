# Proposal

Issue: #40

## Why

The owner wants to run the game on a server of their own, set up by an installation script as in Boardcraft. So far `compose.yaml` builds the images from the source and listens on the local machine only, and nothing says how to keep the data or update.

## What Changes

- Add `deploy/install.sh`, which asks for the settings, generates the secrets and starts the frontend, the backend and the database.
- Add `deploy/update.sh`, `deploy/backup.sh` and `deploy/restore.sh`, adapted from Boardcraft, with the same menu and options.
- Add `deploy/compose.yaml`, `deploy/.env.example` and a short `deploy/README.md`.

### Assumptions (chosen without asking, easy to change)

- A reverse proxy with TLS is in front of the game, as for Boardcraft.
- The port is 8081, because Boardcraft uses 8080 by default.
- The version is `edge` until there is a release.

## Capabilities

### New Capabilities

- `server-installation`: setting up, updating, backing up and restoring the game on a server.

### Modified Capabilities

None.

## Impact

- **Code**: only new files in `deploy/` and `scripts/`, a CI step and a link in `README.md`.
- **Systems**: none are touched; the owner runs the commands on the server.
