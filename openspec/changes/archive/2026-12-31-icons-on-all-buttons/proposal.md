# Icons on all buttons

Issue: #290

## Why

Many buttons had only a text in a small pixel font, so they were hard to tell apart at a glance. Buttons of one group had the width of their text, which looked untidy.

## What Changes

- Every button in the game, on the account page and in the admin area has a pixel icon, also the buttons of the controller on touch screens.
- Buttons that stand together are equally wide.

## Capabilities

### Modified Capabilities

- `small-screens`: icons and widths of buttons, on all screens

## Impact

`frontend/src/icons.css` with all icons, `map/action-icons.ts` for what can be done at a place, the style sheets, and `data-icon` on the buttons. A browser test checks both rules.
