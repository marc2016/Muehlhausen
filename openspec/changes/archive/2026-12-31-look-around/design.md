# Design

## Context

The scene draws what is in view and centres the view on the character in one place (`follow`).

## Goals / Non-Goals

**Goals:** an admin reaches every corner of the map quickly, also on a phone, and gets back with one tap.

**Non-Goals:** a wider zoom, flying the character, looking through the eyes of other players.

## Decisions

### The view gets a place of its own

While an admin looks around, `follow`, the street name, the mini map, the large map and notes use the place in view instead of the character's. Everything else goes on with the character, so animals, errands and other players notice nothing.

### Dragging moves the map with the finger

The point under the finger stays under it, at every zoom. The centre is kept inside the map, so that the view turns back at once at the edge.

### Keys are stopped before the game hears them

One listener on the window lets only the keys for moving and zooming through. New keys of the game need no check of their own. Dialogs keep all their keys.

### The controller is hidden

Dragging is enough on a phone, and the screen stays free for the map.

## Risks / Trade-offs

- [Fast moves show parts not drawn yet] → The simpler picture of the map is visible there, as when zooming out.
- [Phaser loses a finger that slides over a button] → While the map is dragged, the displays above it let touches through.
