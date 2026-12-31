# Publish images sooner

Issue: #241

## Why

On a day with many merges `edge` lags behind `main`. Each commit of a pull request is checked twice, as a push and as a pull request, so the runs on `main` wait for free machines. And one slow machine that misses the speed limits of the browser test keeps `main` from publishing, although the pull request has already kept to them.

## What Changes

- CI and the OpenSpec check run for pull requests, for pushes to `main` and, as before, CI for version tags. A push to another branch starts nothing on its own.
- After a merge, a speed limit that is exceeded leaves a warning. In pull requests it still fails the check. A game that does not start still keeps the images from being published.

## Capabilities

### Modified Capabilities

- `delivery-pipeline`: when the checks run, and what a slow measurement does on `main`

## Impact

- **Code**: `.github/workflows/ci.yml`, `.github/workflows/openspec.yml`, `frontend/e2e/speed.e2e.ts`, `AGENTS.md`. The game does not change.
- A branch without a pull request is no longer checked; a draft pull request is enough to get the checks.
