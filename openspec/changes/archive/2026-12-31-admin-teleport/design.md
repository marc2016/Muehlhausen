# Design

## Context

The mini map opens a map of the whole village for everyone (#52). The notes (#32) find out who is an admin. The position of a player is decided by the browser; the server only passes it on.

## Goals / Non-Goals

**Goals:** two taps to any place; no new display on the screen.

**Non-Goals:** protection against changed clients.

## Decisions

### The notes say who is an admin

`createNotes` calls back once an admin is known, also right after the sign-in. Asking the server a second time was rejected, because both answers could differ.

### Letting go decides

On a phone a finger covers a large part of the map. The place is therefore marked and named while the finger slides, and the character goes there when it lifts.

### The nearest free place

Circles around the chosen place are searched outwards for a point where the character fits, up to 60 metres, which is more than half the largest building.

### Vehicles stay behind

The scene already takes the player out of a vehicle when a loaded game puts them elsewhere. Teleporting uses the same way.

## Risks / Trade-offs

- [Someone who changes the game in their browser can teleport without being an admin] → They could already set any position before, because the server does not check the way. Accepted; nothing in the game can be gained by it.
