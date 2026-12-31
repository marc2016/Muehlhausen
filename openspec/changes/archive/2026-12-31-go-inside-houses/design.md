# Design

## Context

`MapScene` owns the map, the player and the input. The map stores only the outside of a building; several other changes (#6, #8, #12, #14, #4) touch the same scene at the same time. See proposal.md for the motivation.

## Goals / Non-Goals

**Goals:** interiors in the look of the map; few changes to `MapScene`; no new data to load.

**Non-Goals:** stairs, residents, things to use, showing other players inside.

## Decisions

### A scene of its own

A `HouseScene` runs while `MapScene` sleeps, so the map keeps its state and its drawn ground and costs no time. Putting rooms on the map itself would mix two sets of obstacles and pictures in one scene. The player is moved by the same `walk` as outside, which only needs to know what is blocked.

### Doors open by walking into them

The player enters when they push upwards at a door. That works the same with keys and with a finger and needs no button. Going along a front does not open a door, because the direction has to be mainly upwards.

### Rooms are computed from the building

`interior.ts` derives the rooms from the size of the building and a hash of its number and door, in the way façades are already derived. Nothing is stored, and nothing about real residents can get in. Rooms lie side by side, each with furniture along the back wall and a group in the middle; a strip along the front wall stays free, so every room can be reached. Layout and drawing are separate, so the layout can be tested without a browser.

### Rooms are larger than the house

Eight units are a metre outside, but the figure is over two metres wide on that scale. Rooms at the outside scale would not hold furniture, so the inside is larger than the outline, as is common in this kind of game.

## Risks / Trade-offs

- [The number of a building changes when the map is rebuilt] → its rooms then change once, which harms nothing as long as nothing is stored about them.
- [The player enters a house by accident] → they face the door again after leaving, and going out takes one step.
