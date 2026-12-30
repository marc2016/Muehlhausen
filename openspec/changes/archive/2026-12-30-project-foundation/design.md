# Design

## Context

The repository is empty apart from the OpenSpec setup. Boardcraft, by the same owner, already ships a frontend and a Java server as two images on GHCR; its pipeline and Dockerfiles are the model here, reduced to what this game needs. See proposal.md for the motivation.

## Goals / Non-Goals

**Goals:**

- A skeleton that later changes extend without rework: scenes in the frontend, endpoints in the backend.
- One origin for the browser, so that neither CORS nor cross-site cookies become a topic.

**Non-Goals:**

- Maps, characters, sound, accounts, saved games and real-time play.
- Hosting the game. This change publishes images and does not deploy them.

## Decisions

### Phaser 4 with TypeScript and Vite

The owner leans towards Phaser. Version 4 is the current major version, so a new game starts there. TypeScript catches mistakes in the messages shared with the server early, and Vite is what Boardcraft uses. No React: the title scene needs no interface library, and a later change can add one if menus call for it.

### Pixel rendering

Phaser runs with `pixelArt: true` and a fixed internal resolution of 480 × 270, scaled to the window with its proportions kept. 480 × 270 fits Full HD exactly four times. The tile size is left to the map change (#3).

### Spring Boot on Java 25

This is the stack of Boardcraft, so the owner knows it, and it supports WebSocket for #4. Quarkus or plain Netty would start faster, but would be a second stack to maintain. The backend uses the web and actuator starters only; the health endpoint shows no details.

### nginx as entry point

The frontend image uses the unprivileged nginx image. It delivers the built game and forwards `/api/` to the address in `MUEHLHAUSEN_BACKEND_URL`. The name is resolved per request, so the frontend starts without the backend. The entry page is always revalidated, and files with a hash in their name are cached for a year.

Alternative: the backend delivers the game from one image. The owner asked for two images.

### One CI workflow with publishing at the end

`ci.yml` has the jobs `frontend`, `backend` and `images`. The `images` job builds both images, runs `scripts/smoke-test.sh` against them, builds them for both platforms and only then pushes them with the workflow's own `GITHUB_TOKEN`. Pushing both in the last step keeps their tags in step. Only this job has `packages: write`.

## Risks / Trade-offs

- [Phaser 4 has fewer examples than Phaser 3] → Use the official documentation and keep the scenes small.
- [New packages on GHCR can start as private] → The README says how the owner makes them public.
- [Without a database, nothing is kept across restarts] → Nothing needs saving yet; the first change that does adds it.
