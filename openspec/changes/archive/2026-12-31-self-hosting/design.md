# Design

## Context

Both images are public on ghcr.io. The frontend container is the only entry point and speaks plain HTTP on port 8080. See proposal.md for the motivation.

## Goals / Non-Goals

**Goals:** two files and one command on the server; HTTPS without manual certificates; data that survives updates.

**Non-Goals:** automatic deployment, monitoring, other platforms than Docker Compose.

## Decisions

### Caddy as an optional part

Caddy gets and renews certificates on its own and lets WebSocket connections through without settings. Its command line does all that is needed, so there is no third file. It is a Compose profile: a server that already has a web server on the ports 80 and 443 leaves it out and forwards to port 8080, which only listens on the server itself.

### A folder of its own

The `compose.yaml` in the root builds from the source, for development and the smoke test. Mixing both would need more switches than a second small file.

## Risks / Trade-offs

- [The tag `edge` changes with every merge] → An update only happens when the owner pulls; `MUEHLHAUSEN_VERSION` pins a release.
