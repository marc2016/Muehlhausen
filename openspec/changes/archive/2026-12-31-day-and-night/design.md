# Design

## Context

`momentOf` already knows a night, but only for New Year's Eve, and draws it as an even dark sheet with rings of light on top. The season comes from the browser's clock. Accounts with the role admin exist, and the server already talks to every game over one connection.

## Goals / Non-Goals

**Goals:** the same time for everybody, light that shows the real colours of what it falls on, one admin menu that other features can add to.

**Non-Goals:** weather, a moon, other behaviour of people and animals at night.

## Decisions

- **The server keeps four numbers, not a ticking clock**: the season or none, the time in the village at a real instant, that instant, and the minutes that a day lasts. Without a start the village has the real time in Germany. Every game works out the time itself, so a fast day needs no more messages than a slow one.
- **Messages carry the server's own time**, so that a wrong clock in a browser does not shift the day. They are sent when a player joins, when an admin changes something, and every 20 seconds with the ping.
- **The sun is computed** from date, time and the place of the village. A table of hours would have to know every month.
- **A chosen season changes the look only.** The length of the day still follows the date; whoever wants a long summer evening sets the date too.
- **Light is a small picture multiplied over the view.** It starts with the colour of the sky, and lamps add to it. A flat dark sheet can only be brightened with white fog, whereas this gives back the colours. The picture is about 200 points wide on every screen, so it costs little on phones.
- **One admin menu made of parts** (`frontend/src/admin/menu.ts`): each feature hands in a section. The debug display uses it too.
- **Without a server**, as in the preview, the menu changes the time for that page only.

## Risks / Trade-offs

- [Playing after work in winter is always in the dark] → lamps, torch and headlights make every place usable, and an admin can make days shorter.
- [Light shines through walls and roofs] → the lights are small; shadows would cost far more than they add.
