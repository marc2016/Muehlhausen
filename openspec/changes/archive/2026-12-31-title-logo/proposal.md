# Proposal

Issue: #49

## Why

The game shows its name as plain text and has no icon in the browser. The owner drew a logo for the village and chose the wooden sign from five pixel versions of it.

## What Changes

- The title scene shows the wooden sign "Unna Mühlhausen", hanging on chains from the top of the screen, instead of the plain name.
- The mill with its wheel, taken from the logo, becomes the icon of the page in the browser tab and on the home screen.

## Capabilities

### Modified Capabilities

- `platform-runtime`: the title scene shows the name as the logo, and the page has an icon.

## Impact

- **Code**: `frontend/src/TitleScene.ts`, `frontend/index.html`.
- **Images**: `frontend/public/title/logo.png`, `frontend/public/icon.png`.
