# Design

## Context

The server already tells all games what each player looks like, whenever that changes or somebody joins. Until now there were no names in the village.

## Goals / Non-Goals

**Goals:** names that can be read on every screen, at every zoom, at night and in snow; no extra traffic for each movement.

**Non-Goals:** colours for roles, a switch to hide names, names on the maps, names inside houses (players do not see each other there).

## Decisions

### The name travels with the look

It changes as rarely as the avatar, so `looks` carries it and the positions stay as small as they are.

### HTML instead of a part of the picture

The names lie in the box of the game, above the canvas and below all displays. They keep their size when the view goes out, night and weather cannot cover them, and the browser draws every Latin letter. They are set as text, never as HTML, because players choose them.

### Names in rows

A name that would cover another moves up by a row. This also serves several players in one vehicle.

## Risks / Trade-offs

- [Many players in one place make a tower of names] → Accepted; there are 50 players at most.
- [Nicknames are also used to sign in] → They were chosen as public names, and the server slows down guessing passwords.
