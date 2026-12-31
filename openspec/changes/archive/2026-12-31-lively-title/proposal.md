# Lively title

Issue: #110

## Why

The title screen is the first thing a player sees, and it shows only the logo on a flat sky with a green stripe. It says nothing about the village.

## What Changes

- Below and beside the logo stands a small skyline of the village: houses, a mill with a turning wheel, trees and hills.
- Clouds drift, birds fly, chimneys smoke, people walk along the street, and animals and insects move on the meadow.
- The picture fits the season and the time of day of the village, with lit windows at night, snow in winter, Christmas lights and fireworks on their days.
- The line that says how to start stands on a small board below the sign, so that it can be read in front of the houses.

## Capabilities

### Modified Capabilities

- `platform-runtime`: what the title scene shows behind the logo

## Impact

`frontend/src/TitleScene.ts`, the new folder `frontend/src/title/`, and a few exports in `frontend/src/map/`. The server does not change.
