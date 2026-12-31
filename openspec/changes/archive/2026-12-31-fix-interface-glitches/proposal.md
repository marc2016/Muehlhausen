# Fix visual glitches in the interface

Issue: #186, #149, #144

## Why

A check of all windows and displays in 14 sizes, from a first iPhone SE to an iPad and a large screen, found parts that were cut off, lay over each other or did not show at all.

## What Changes

- The binoculars show their round view again. Since the picture has a box of its own, the frame lay behind it.
- The avatar builder uses its layout for low screens only sideways. On the smallest phones upright, half of it was out of reach. The view of a photo follows the same rule.
- The help on computers leaves room for the buttons on the right (#149).
- One text at a time: while somebody asks, messages, notices and, on small screens, the pointer to the errand wait. On small screens a notice also waits for messages and help, and no longer covers the controller.
- The names of the buttons R2 and A no longer touch sideways, and long names of devices and menu tiles stay inside their buttons. Sideways the menu fits without scrolling.
- On the title, the window for signing in no longer cuts the texts at the bottom in half, and the sign no longer looks out behind the avatar builder.
- The clock stands in one line with the height and the season on computers.
- Long mail addresses break in the settings of the admin area instead of making the page wider.
- The list of places on the map of the village has room for its names on phones.
- The controller on 320x454 screens was checked again and fits (#144).

## Capabilities

### Modified Capabilities

- `small-screens`: one text at a time, nothing cut off

## Impact

`frontend/src/style.css`, `admin-area/admin.css`, `TitleScene.ts`, `MapScene.ts`, and browser tests in `frontend/e2e/`.
