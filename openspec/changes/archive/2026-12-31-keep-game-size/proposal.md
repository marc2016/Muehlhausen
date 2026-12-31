# Keep the size of the game when a phone is turned

Issue: #151

## Why

After a phone is turned to landscape and back, the game stays zoomed out: menu, joystick and buttons are less than half their size, and the game draws almost five times as many pixels. Only reloading the page helps.

## What Changes

- The game takes its size from a box on the page that its own canvas cannot stretch, not from `innerWidth` and `innerHeight`.
- The page cannot be zoomed out below its own size. Zooming in still works.
- The night sky and the window of the title take their sizes the same way.

## Capabilities

### Modified Capabilities

- `small-screens`: turning the phone

## Impact

`frontend/index.html`, `frontend/src/main.ts`, `screen.ts`, `style.css`, `TitleScene.ts`, `camp/stars.ts`.
