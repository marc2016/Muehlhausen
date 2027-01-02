# Proposal

Issue: #711
Version: minor

## Why

Marc asked for shadows of clouds in summer. Of three designs he chose a few large, soft ones while the sun shines, and many with patches of sun between them when the weather is "Wolken".

## What Changes

- In summer the shadows of clouds drift over meadows, streets and houses.
- The weather decides how many there are. They close up and vanish before rain, and fade when the sun sets.

## Capabilities

### Modified Capabilities

- `weather`: clouds throw shadows in summer.

## Impact

- **Code**: `frontend/src/map/clouds.ts` (new), `MapScene.ts`
- **Server**: none
