# Design

## Context

Phaser says when a frame begins, when the scenes are updated and when they are drawn. A browser does not tell a page how long the graphics chip works.

## Goals / Non-Goals

**Goals:** an admin sees at a glance whether the game runs well, and if not, which part of it is slow and where in the village.

**Non-Goals:** figures from other players' devices, load of the server, keeping a history.

## Decisions

### Marks instead of a profiler

The scene sets a mark after each part of its work, and the time since the last mark counts for that part. What is left between two frames is the time of the browser and the graphics chip, or waiting for the screen. While the display is closed, a mark does nothing.

### Judgement in a function of its own

`findings` turns the figures into sentences. It knows neither Phaser nor the page, so that tests can cover it. A steady 30 frames per second with little work is called a limit of the device, such as the power saving mode of an iPhone, and not blamed on the game.

### Turned on in the admin menu

The menu appears when the notes find an admin, so the display also works in the preview, which has no accounts. The figures come from the admin's own browser and hold no secrets, so the server need not guard them.

### Response time by a small request

The messages of the game are not answered one by one. While the display is open, the game asks `/api/info` every five seconds and takes the time.

## Risks / Trade-offs

- [Measuring costs time itself] → The figures are written twice a second, and only while the display is open.
- [Time in the background looks like a stutter] → The frame in which the page was hidden is left out.
