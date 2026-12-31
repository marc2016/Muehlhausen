# Start the game in a browser in CI

Issue: #158

## Why

No automatic check starts the game in a browser. The white screen where the browser forbids the connection (#41) and the start that had become four times slower (#109) both reached `main`, because the unit tests do not run the map scene and the smoke test only asks the server.

## What Changes

- A browser test starts the built game in Chromium, without the backend, on every push and pull request.
- It fails when the map does not appear, when an error is thrown, when a forbidden connection keeps the map away, or when turning the phone changes the controller.
- It fails when the start or the game's own work per frame takes far longer than today.
- One command runs the same test locally.

## Capabilities

### Modified Capabilities

- `delivery-pipeline`: the game is started in a browser before images are published

## Impact

- **Code**: `frontend/e2e/`, `frontend/playwright.config.ts`, `frontend/package.json`, `.github/workflows/ci.yml`, `README.md`. The game itself does not change.
- **Dependencies**: `@playwright/test`, for development only.
