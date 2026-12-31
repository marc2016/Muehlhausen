# Stay in the helicopter

Issue: #373

## Why

A flying helicopter sometimes disappeared and left the player on the street. In the air the game treated the player as somebody on foot, so people and animals below pushed them aside. The player was then no longer where the helicopter was, which the game takes for a teleport: it put the player on the ground and the helicopter back on its pad.

## What Changes

- People and animals push the player aside only on foot, not in the air.
- When winter ends while the player flies over the lake, they stay in the air instead of being put on the shore.

## Impact

- Specs: `vehicles`
- Code: `frontend/src/map/life.ts`, `frontend/src/MapScene.ts`
