# Proposal

Issue: #318

## Why

The map is about 1.3 MB compressed (`world.json` and four pictures). It was fetched only after the tap on the title, so on a slow connection the player looked at "Karte wird geladen ..." although the title had been on the screen for seconds before.

## What Changes

- The files of the map are fetched as soon as the page opens, while the title is shown. After the tap the map takes them from there.
- If they are not there yet, or fetching them failed, the map fetches them itself as before.

### What the issue got wrong, and what is left out

- The issue said that the server forbids browsers to keep the files. That was wrong: the files in `/assets/` have been kept for a year since the start, and only the entry page and the map are asked for again, which costs one short answer each.
- A build of Phaser with only the parts in use would save about 400 KB compressed on the first visit only. Phaser 4 comes as one file that cannot be cut by the bundler, so this would need a build of Phaser of our own that has to be kept up with every update. Not done.
- What only admins need is about 2 % of the game's code. Loading it later is not worth a second request.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `map-view`: the map is fetched while the title is shown.

## Impact

- **Code**: new `frontend/src/map/files.ts`; `main.ts` and `MapScene.ts`. The server stays as it is.
