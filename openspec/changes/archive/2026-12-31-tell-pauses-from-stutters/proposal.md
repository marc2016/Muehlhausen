# Proposal

Issue: #293

## Why

The debug display reported stutters of up to 31 seconds on the owner's Mac. The game's own work was not the cause: the browser asked for no frames, although it did not call the page hidden. Such pauses hide the real stutters. Another one of 424 ms was named only by the village, although it probably belongs to building the map behind the dark screen.

## What Changes

- Waits of more than a second in which the page kept running are listed as pauses of the browser, with how many passed while another window was in use. They are no stutters.
- A page that is really frozen is still reported, and so is the game's own work in a pause.
- Stutters while the map is still dark are listed under "Aufbau der Karte" and do not count as trouble since the display was opened.

### Assumptions (not yet confirmed by the owner)

- The long waits on the owner's Mac were such pauses. This could not be tried in Safari; the next report will show it.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `debug-display`: tells pauses of the browser and the building of the map from stutters.

## Impact

- **Code**: `frontend/src/debug/` and the call in `MapScene.ts`. The server stays as it is.
