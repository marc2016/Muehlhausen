# Tasks

## 1. Backend

- [ ] 1.1 Create the Spring Boot project on Java 25 in `backend/` with the Maven wrapper and the version property `${revision}` (default `0.0.0-dev`), and verify `./mvnw verify` succeeds
- [ ] 1.2 Add `GET /api/info` with name, version and commit, and verify with tests that it answers 200 and that unknown `/api/` paths and `/` answer 404
- [ ] 1.3 Expose only the health endpoint without details, and verify with a test that it answers 200 with `UP`
- [ ] 1.4 Write `backend/Dockerfile` (non-root, health check, version and commit as build arguments), and verify a container becomes healthy and reports the version it was built with
- [ ] 1.5 Describe local backend development in `README.md`, and verify the commands run as written

## 2. Frontend

- [ ] 2.1 Create the Phaser, TypeScript and Vite project in `frontend/` with scripts for lint, format check, type check, test and build, and verify each succeeds
- [ ] 2.2 Set up pixel rendering at 480 × 270 with scaling to the window, and verify in a browser at two window sizes that proportions and hard pixel edges are kept
- [ ] 2.3 Add the title scene with name, version and server status in German, and verify with tests the reachable and the unreachable server
- [ ] 2.4 Forward `/api/` to the local backend in the development server, and verify the title scene shows the backend's version
- [ ] 2.5 Write `frontend/Dockerfile` and the nginx configuration (`MUEHLHAUSEN_BACKEND_URL`, own health path, cache rules), and verify the container is healthy with and without a backend
- [ ] 2.6 Describe local frontend development in `README.md`, and verify the commands run as written

## 3. Both together

- [ ] 3.1 Add `compose.yaml` with both containers, and verify `docker compose up --build` serves the game with the server shown as reachable
- [ ] 3.2 Add `scripts/smoke-test.sh`, which checks both containers through the frontend, and verify it passes, and fails when the forwarding is broken

## 4. Delivery

- [ ] 4.1 Add `.github/workflows/ci.yml` with the jobs `frontend` and `backend`, and verify both pass on a pushed branch
- [ ] 4.2 Add the job `images` with smoke test, both platforms, tags and labels, and verify on a pull request that both images are built and not published
- [ ] 4.3 Describe the images, their tags, making the packages public and releasing a version in `README.md`, and verify the image names and tags match the workflow

## Workflow follow-up

- Archive the change in the pull request that closes #2.
- After the merge, check that `edge` and `sha-…` of both images are on GHCR for `amd64` and `arm64`.
