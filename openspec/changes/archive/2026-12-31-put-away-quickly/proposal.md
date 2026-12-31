# Put away what is in hand with one press

Issue: #369

## Why

Whoever holds something has to open the bag, find the thing among all others and choose it again to have free hands. That takes long, above all on a phone.

## What Changes

- On foot and outside, the key G, a button "Wegstecken" on the screen and L1 on the controller put away whatever is in hand.
- What was in use ends. A torch that is put away goes out.
- With empty hands the button is not there.

## Capabilities

### Modified Capabilities

- `devices`: one button puts away what is in hand

## Impact

`frontend/src/MapScene.ts`, `gear/gear.ts`, `map/action-icons.ts`, the help, `README.md`, and a browser test in `frontend/e2e/`.
