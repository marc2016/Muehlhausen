# Design

## Context

The zoom (#8) has fixed steps, each twice as wide as the one before, so that pixels stay whole. A jump of a whole step while driving would be too much and too sudden.

## Goals / Non-Goals

**Goals:** a calm, continuous movement of the view; the same sharp picture as before when slow or on foot; no stutter from drawing more of the map.

**Non-Goals:** moving the view ahead of the vehicle; a setting to turn this off.

## Decisions

### Glide between the steps instead of using them

The view widens by a factor on top of the chosen step. It follows the speed with a delay, longer on the way back, so that braking for a curve does not make the picture pump.

### Smooth the pixels only meanwhile

At sizes in between, picking the nearest pixel makes some pixels larger than others, and they flicker while the view moves. Phaser can smooth just the edges of the pixels. This is switched on when the view leaves the step and off when it is back, so the still picture does not change.

### Fill the wider view over several pictures

As at the wide steps, missing ground is drawn within a time budget per picture, from the middle outwards. What stands on the map is looked for again only when an edge of the view has moved far enough.

## Risks / Trade-offs

- [A wider view costs more time on slow phones] → The factor is limited to two, and the budget keeps the game reacting.
