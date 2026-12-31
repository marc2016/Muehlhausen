# Proposal

Issue: #104

## Why

The owner wants to scroll over the whole map as an admin to look at everything, without walking or driving there.

## What Changes

- The admin menu gets a part "Umblick". It lets go of the character: the view moves by dragging, with the arrow keys or WASD, and zooms as always.
- The character stays where it is. The button "Zurück zur Figur" or the Escape key ends it.
- Meanwhile only what helps to look around is on the screen: the place, the mini map, the zoom buttons and the way back.
- A tap on the large map moves the view there, and a note names the place in view.

### Assumptions (not yet confirmed by the owner)

- The furthest zoom stays as it is, about 300 metres on the longer side of the screen.
- Others still see the character standing where the admin left it.

## Capabilities

### New Capabilities

- `look-around`: how admins look at any part of the map without their character.

### Modified Capabilities

None.

## Impact

- **Code**: new `frontend/src/admin/look.ts`, a few places in `MapScene.ts` that follow the view instead of the character, a part of the admin menu, styles. The server stays as it is.
