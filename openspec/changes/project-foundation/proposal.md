# Proposal

Issue: #2

## Why

The repository holds no code yet. The map, the characters and the multiplayer mode all need a game that starts in the browser, a server it talks to, and a way to ship both. This change lays that foundation before any game content is built.

## What Changes

- Add `frontend/`: a browser game built with Phaser and TypeScript. It opens with a title scene that shows the name of the game, its version and whether the server is reachable.
- Add `backend/`: a Java server with a health endpoint and an endpoint that reports its name, version and commit.
- Ship them as **two separate Docker images**, `muehlhausen-frontend` and `muehlhausen-backend`. The frontend container is the only entry point for browsers and forwards `/api/` to the backend container.
- Add a `compose.yaml` that starts both containers together.
- Add a CI workflow that checks both parts on every push and pull request, tests the two containers together, and publishes both images to the GitHub Container Registry from the default branch and from version tags only.
- Extend the README with how to develop, run and release the game.

### Assumptions (proposed defaults, not yet confirmed by the owner)

- The frontend uses Phaser and the server Java, which the owner named as the likely choice. The server uses Spring Boot, as Boardcraft does.
- Texts in the game are German. More languages would be a change of their own.
- There is no database yet. It comes with the first change that has something to save.
- There is no real-time connection yet. It comes with the multiplayer mode (#4).

## Capabilities

### New Capabilities

- `platform-runtime`: how the frontend and the backend start, are configured, reach each other and report health and version.
- `delivery-pipeline`: how changes are verified and how the two container images are built and published.

### Modified Capabilities

None: no specs exist yet.

## Impact

- **Code**: adds `frontend/`, `backend/`, `compose.yaml`, `scripts/smoke-test.sh` and `.github/workflows/ci.yml`; extends `README.md`.
- **Dependencies**: Phaser, TypeScript and Vite for the frontend; a JDK and Spring Boot for the backend; nginx in the frontend image.
- **Systems**: GitHub Actions and the GitHub Container Registry. After the first publication the owner may have to set both packages to public.
