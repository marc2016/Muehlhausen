# Keys for every action

Issue: #291

## Why

At a computer some things, such as a second deed beside an animal, had no key, and which key did what stood only in a help text that goes away.

## What Changes

- Everything that can be done at a place has a key, and its button shows it.
- The buttons at the edge of the screen show their keys. New keys: N for the map, 1 to 3 for the quick buttons, B for a note and O for the admin menu.
- Two actions that are offered at once never share a key, and keys rest while the player writes.
- Touch screens show no keys.

## Capabilities

### Modified Capabilities

- `small-screens`: which key a button has and where it is shown

## Impact

`frontend/src/map/action-keys.ts`, `map/hud.ts`, the scenes, the panels and the key table in the README. A browser test checks the keys at a computer and on a phone.
