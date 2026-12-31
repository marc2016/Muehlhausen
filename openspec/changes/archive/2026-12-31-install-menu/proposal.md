# Proposal

Issue: #137

## Why

The owner wants an install script with a menu to choose what to do. So far `install.sh` asks the questions of the setup straight away, and the menu for everything else is in `update.sh`, which one has to know about. The owner's project Boardcraft has the same split.

## What Changes

- `install.sh` opens with a menu in a terminal: install, install with the data of a backup, or manage an installation it finds in this folder or a subfolder.
- Managing opens the menu of `update.sh`, which gains three choices: change settings, start or restart, and stop.
- `install.sh --setup` skips the menu. Without a terminal nothing changes: the setup runs as before.

### Assumptions (chosen without asking, easy to change)

- The menu is a numbered list in English, like the one of `update.sh` and of Boardcraft.
- The menu offers no way to delete an installation, because the saved games would be gone.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `server-installation`: the setup script opens with a menu, and the menu of an installation changes settings, starts and stops.

## Impact

- **Code**: `deploy/install.sh`, `deploy/update.sh`, `deploy/README.md` and `scripts/update-test.sh`.
- **Existing installations**: they get the new choices with the next run of `update.sh`, which replaces itself. All options stay.
