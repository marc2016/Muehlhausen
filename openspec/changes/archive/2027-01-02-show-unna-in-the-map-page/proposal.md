# Proposal

Issue: #624
Version: patch

## Why

Marc wants to look around the new town of Unna freely, without a character. The page with only the map can do that, but it opens in Mühlhausen, and nobody finds the places of a map that is over five kilometres wide. A finger that starts on the cross in the middle also does not move the map, and two fingers there magnify the whole page.

## What Changes

- The page opens at the market of Unna, and then where one last looked.
- A choice "Orte" jumps to known places of Unna and to Mühlhausen.
- Dragging and pinching work from everywhere on the map, also on the cross. A tap on the cross still keeps the point.

## Impact

- `frontend/viewer/`, `frontend/src/viewer/`. The game does not change.
