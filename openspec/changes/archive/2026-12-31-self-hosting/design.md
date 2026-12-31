# Design

## Context

Both images are public on ghcr.io. The frontend container is the only entry point and speaks plain HTTP on port 8080. The owner already runs Boardcraft, which has scripts for setup, update, backup and restore. See proposal.md for the motivation.

## Goals / Non-Goals

**Goals:** one script to install; the same handling as Boardcraft; settings and data that survive every run.

**Non-Goals:** TLS certificates, monitoring, other platforms than Docker Compose.

## Decisions

### Adapt the scripts of Boardcraft

They are tested and the owner knows them. What the game does not have is left out: uploaded files, a public address and an encryption key. The admin code is new. The alternative, one shared script for both projects, would tie their releases together.

### Secrets are made on the server

`install.sh` generates the database password and the admin code into `.env`, readable by its owner only, and does not print them. An admin code that was emptied on purpose stays empty.

### A folder of its own

The `compose.yaml` in the root builds from the source, for development and the smoke test. Mixing both would need more switches than a second small file.

## Risks / Trade-offs

- [The tag `edge` changes with every merge] → An update only happens when the owner runs it or switches automatic updates on; `MUEHLHAUSEN_VERSION` pins a release.
- [The scripts are copies] → Fixes in Boardcraft have to be carried over by hand.
