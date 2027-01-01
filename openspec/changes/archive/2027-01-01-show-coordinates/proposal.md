# Proposal

Issue: #509
Version: minor

## Why

Marc walks through the village and tells on the phone what is wrong there. For that he needs to read out where it is. The debug display names the place, but in small print among other figures, and only that of the character.

## What Changes

- Admins can show the coordinates of their character, in whole metres as in `world.json`, large enough to read out, with the street.
- A tap on the village marks a spot with a ring and shows its coordinates instead. A tap on the coordinates, or moving the spot out of view, forgets it.
- While looking around and through binoculars, the coordinates are those of the middle of the view, which a small ring marks.
- "Koordinaten" in the admin menu turns them on and off, remembered on the device. They are off at first; in the preview without accounts they are on.

### Assumptions (not yet confirmed by the owner)

- On a phone held upright they wait until the help has gone, so that they do not cover the character.

## Capabilities

### New Capabilities

- `coordinates`: what admins see about places on the map.

## Impact

- **Game**: `frontend/src/admin/coordinates.ts`, `MapScene.ts`, `style.css`. Nothing on the server.
