# Design

## Context

The season comes from the date in Germany, see `calendar.ts`. The server does not know about it.

## Goals / Non-Goals

**Goals:** snow that is seen on the white ground, at every zoom, the same for everyone.

**Non-Goals:** rain and other weather, real weather data, snow that piles up.

## Decisions

### The time decides about the weather

Each 20 minutes have one shower at the most. Whether, when, how long and how hard it snows follows from the number of these 20 minutes, so all players see the same without a message from the server. Chance in each browser would let it snow for one player and not for the one beside them.

### Flakes belong to the view, but do not move along with it

A fixed number of flakes fills the view, and one that leaves it comes back on the other side. When the player walks, the flakes are moved back by as much, so that they seem to fall in the village and not on the screen. From further away they grow with the pixels, so the number stays the same and they stay visible.

### Flakes have a shade

White flakes would vanish on the white ground. Each has a bluish shade, and by day the view gets a little darker.

## Risks / Trade-offs

- [Players whose clocks differ see the snow begin at different moments] → A shower begins over a minute, so some seconds do not matter.
