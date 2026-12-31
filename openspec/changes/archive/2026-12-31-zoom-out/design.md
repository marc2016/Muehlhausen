# Design

## Context

One piece of ground takes about 20 ms to draw, and a wide view needs several hundred of them. The design of the map (#3) already expected a coarser picture of the ground for this.

## Goals / Non-Goals

**Goals:** a view of a whole field, sharp pixels, a game that stays fast.

**Non-Goals:** a map of the whole village to look up places; zooming by itself when driving fast.

## Decisions

### Fixed steps, each twice as wide

Every step doubles what is in view. First the pixels of the art get smaller on the screen. Once they are as small as those of the page, the art itself is reduced by two, four or eight, and one pixel of the reduced picture still covers whole pixels of the screen. Smooth zooming was rejected, because it blurs pixels or gives them different sizes.

### Reduce the art in the game, not on the graphics card

The graphics card would pick single pixels, and thin lines would flicker while the view moves. Instead each picture is blended once: edges stay hard, shadows stay faint. The ground is not drawn in full first, but worked out for fewer points, which takes a quarter of the time or less.

### Fill the view over several pictures

Each picture of the game spends at most about 11 ms on what is still missing, from the middle outwards. Until then the previous step stays visible, and beyond it a plain picture of the whole map.

## Risks / Trade-offs

- [A wide view takes one to three seconds to fill the first time] → The game keeps running meanwhile, and drawn pieces are kept.
- [Reduced pictures of all houses stay in memory] → They take a sixteenth of the space at the furthest steps.
