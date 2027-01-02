# Proposal

Issue: #674
Version: patch

## Why

Whether the game runs smoothly on a phone, whether half the drawing size would help (#365) and whether the phone has enough memory (#317) can only be seen on a real one. Until now that took several minutes of play by hand, twice, and no two runs were alike.

## What Changes

- The admin menu gets "Messen". The game then starts twice by itself, flies the same way over the village in the same evening thunderstorm, near and from far away, once at full and once at half the drawing size, and shows one text to copy.
- If the browser closes the page during a flight, for example because of its memory, the text says so.
- The pictures of people and animals that are kept for later get a limit.

## Capabilities

### Modified Capabilities

- `debug-display`: a measurement that runs by itself.
- `passers-by`: how many of their pictures are kept.

## Impact

- **Code**: `frontend/src/debug/trial.ts` (new), `MapScene.ts`, `TitleScene.ts`, `map/life.ts`
- **Server, map files**: none
