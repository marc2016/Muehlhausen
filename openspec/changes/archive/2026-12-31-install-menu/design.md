# Design

## Context

`update.sh` already has a menu and replaces itself by the newest one. `install.sh` has only the setup. See proposal.md for the motivation.

## Goals / Non-Goals

**Goals:** one command to remember, `sh install.sh`; existing installations and scripted runs keep working.

**Non-Goals:** a graphical dialog; deleting an installation; a German translation of the scripts.

## Decisions

### One menu for an installation, in update.sh

`install.sh` hands over to `update.sh` instead of repeating its choices. Existing installations get the new choices through the self-update, and there is only one place to change. The alternative, all functions in `install.sh`, would double about 600 lines.

### Numbers instead of a dialog

A numbered list works in every shell and over every SSH connection. `whiptail` is missing on many servers.

### Settings are listed from the template

_Change settings_ reads `.env.example`, so a new setting shows up without a change to the script. It leaves out the database password, because changing it in `.env` does not change it in the database, and the version, which has its own choice. All changes are written at once after a yes, and the old `.env` is kept.

### Recognizing an installation

A folder counts when it has `.env` and a `compose.yaml` that names Mühlhausen, so that another program next to it is not offered.

## Risks / Trade-offs

- [A script that ran `install.sh` in a terminal now meets the menu] → `--setup` gives the old behaviour; answers from a pipe without a terminal never see the menu.
