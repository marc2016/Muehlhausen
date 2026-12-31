# Design

## Decisions

- **A fixed box gives the size.** While the canvas is still as wide as the phone was sideways, the browser zooms the page out to show all of it, and `innerWidth` reports that wider page. The game took this size, so it never came back. `#game` is now fixed to the edges of the screen and hides what sticks out, so the canvas can stretch neither the box nor the page.
- **A `ResizeObserver` beside the `resize` event.** Some phones send the event before the page has its new size. The observer comes after the page is laid out, and nothing happens if the size is the same.
- **`minimum-scale=1` only.** Players can still zoom into the page.

## Risks / Trade-offs

- [Checked in Chromium's phone emulation, not on a real iPhone] -> The fix does not depend on how a browser zooms out, because the canvas no longer widens the page.
