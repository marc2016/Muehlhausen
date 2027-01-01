# Redraw the sign for right before left, and take lamps from the Mühlhauser Berg

Issue: #549, #553
Version: patch

## Why

The X on the sign for right before left looks odd. On the northern part of the street Mühlhauser Berg stand three street lamps that are not there in reality. Looking through all signs again showed two traffic signs behind trees at the edge of the road.

## What Changes

- The sign is drawn with the fine pixels of the other warning signs. Its X is the same on both sides and lies in the middle of the white triangle.
- The map build leaves out the lamps of places that have none.
- Traffic signs move out from behind the trees in front of them.

## Impact

- `frontend/src/map/finesigns.ts`, `frontend/src/map/signs.ts`, `tools/map/signs.py`, `frontend/public/map/world.json`
