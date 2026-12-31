# Proposal

Issue: #376

## Why

The owner's Mac (Safari, two players online) reported 35 stutters of up to 78 ms on one street with the cause "Minikarte", while that part takes 0 ms on average. The part also covered the names above the players. Whenever a player came into view, a new tag was made and the page was asked for its width, which makes the browser lay out the whole page in the middle of a frame.

## What Changes

- A name tag is kept and only hidden while its player is out of view. The width of a name is measured once and remembered.
- The debug display measures the names as a part of their own, "Namen", apart from "Minikarte".

Not reproduced: it needs Safari and a second player. The mini map itself takes at most 5 ms in the test browser, so the names are the likeliest cause. If the next values still name "Minikarte", it is the map after all.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `multiplayer`: name tags are reused.

## Impact

- **Code**: `frontend/src/online/names.ts`, `debug/meter.ts`, one line in `MapScene.ts`.
