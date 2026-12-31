# Open the bag faster

Issue: #224

## Why

On phones the bag took two taps, menu and then "Tasche", each time a device was needed. On computers the key I is far from the keys for walking, and nothing told about it.

## What Changes

- Small screens get a button for the bag right at the menu button. The tile in the menu goes away, because it would lead to the same place.
- The key Q opens and closes the bag. The key I still works. The help and the README name Q.
- A click or tap beside the bag closes it.

## Capabilities

### Modified Capabilities

- `finds`: the key Q, and closing the bag with a tap beside it
- `small-screens`: the button for the bag

## Impact

`frontend/src/play/panel.ts`, `style.css`, the help in `MapScene.ts`, `README.md`, and a browser test in `frontend/e2e/`.
