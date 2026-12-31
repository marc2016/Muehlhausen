# From the title to signing in

Issue: #123

## Why

Whoever has to sign in gets a window that covers the logo. The owner wants the title to make room for it.

## What Changes

- The sign with the logo slides up, and the window for signing in or registering comes in below it.
- The sign follows when the window changes its height, and slides back when the player turns back.

## Capabilities

### Modified Capabilities

- `accounts`: how the window for signing in appears

## Impact

`frontend/src/TitleScene.ts`, `frontend/src/title/plan.ts`, `frontend/src/account/gate.ts` and `style.css`. It builds on the window of #102.
