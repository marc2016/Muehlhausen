# Design

## Context

Phaser reads touches on the canvas: one finger gives a direction, two fingers zoom. The displays above the map are HTML.

## Decisions

- **HTML instead of Phaser objects.** The controller is part of the HUD, so it stays sharp at every zoom step and also stays when a house scene covers the map. Its touches never reach the canvas, so holding the joystick and a button does not count as a pinch.
- **The style sheet decides who sees it**, with `(pointer: coarse)`. The buttons with text are hidden there.
- **Pedals only change the direction** that `drive()` gets, in `pedals.ts`. Gas keeps the goal within a turn to the front, the brake keeps it at the rear, so the way vehicles move stays untouched. Bicycles and skateboards cannot go backwards; there the brake only slows down.
- **The joystick alone still drives.** Nobody who is used to dragging has to learn the pedals. Dragging on the picture also keeps working.
- **Buttons act when the finger comes down**, as on a game controller, and are dimmed when they do nothing, so that they do not jump around.

## Risks

- On small phones held sideways space is scarce, so the displays at the top stand in a row there.
