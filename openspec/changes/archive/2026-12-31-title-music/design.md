# Design

## Context

Most browsers allow no sound before the first tap or key. On the title a tap anywhere starts the game or opens the window for signing in.

## Goals / Non-Goals

**Goals:** quiet music on the title wherever the browser allows it; an easy way to turn it off.

**Non-Goals:** a piece of its own for the title; a setting for the volume.

## Decisions

### Try at once, then wait for a tap

The game asks for sound when it opens. Browsers allow that for games on the home screen or pages where the player often listens. If it is refused, the next tap or key asks again, as before.

### The button shows what can be heard

While the browser still refuses, the button shows that the music is off, and a tap turns it on. Turning it off chooses the existing mode without music, so the choice also holds on the map and is remembered.

### The same music goes on

Only the volume differs between title and map, so the piece does not begin again when the game starts.

## Risks / Trade-offs

- [The map takes a while to load and notes could be missing meanwhile] → What was missed is left out, as on the map.
