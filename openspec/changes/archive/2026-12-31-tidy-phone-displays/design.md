# Design

## Decisions

### The style sheet decides what is small

Touch screens, and windows up to 600 pixels wide or 480 pixels high, get the compact layout by a media query. The same elements serve both layouts, so turning the phone needs no code.

### Every part puts its own tile into the menu

Bag, sound, notes and admin menu call `addTile`, as they add their button on large screens. New functions do the same instead of adding another button to the screen.

### Unused buttons keep their place

They are invisible but not removed, so that no button moves under a finger.

### Hidden displays are kept in the browser

They belong to the screen in the hand, not to the saved game.

## Risks / Trade-offs

- [The season and the height are no longer on the screen] → The menu shows them.
- [A question covers the mini map while it is open] → Otherwise it would cover the player on the smallest phones.
