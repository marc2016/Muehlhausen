# Design

## Context

`GameMap` reads `land` (two pixels per metre), `edges` (three channels in four bytes) and `walks` in a handful of places: `edge`, `walk`, `cover`, `land`, the painting of the ground and `overview`. `Painter` sends each helper a copy of everything. Most of the map is far from any edge, where the numbers are all 255, or is one kind of land.

Distinct squares measured with a script on the files of `main`, each channel on its own, with one more row and column for the edges:

| Side of a square | Edges | Land | Pavements | Together |
| ---------------- | ----- | ---- | --------- | -------- |
| whole, as today  | 32.1  | 32.1 | 8.0       | 72.3 MB  |
| 16               | 3.4   | 3.6  | 1.6       | 8.6 MB   |
| 32               | 4.3   | 7.3  | 1.8       | 13.3 MB  |
| 64               | 6.1   | 13.2 | 2.4       | 21.7 MB  |

## Goals / Non-Goals

- Goal: the map of #404 takes less memory than the map of today.
- Non-goal: the memory of painted pictures and textures (#317), and the time in which `world.json` is read.

## Decisions

- **Squares of 16 pixels, equal ones kept once.** A list says for each place on the map where its square begins. Squares of edges and pavements hold one more row and column, so that the blending between four pixels never needs a second square and costs as much as today.
- **Not loaded in parts while the player walks.** Traffic, trains, paths and the large map ask for places far away at any time, and would all have to wait for a part. Keeping everything, but small, needs no change there, and nothing can be missing.
- **Plain objects, not a class.** They are sent to helpers, and a class would lose its functions on the way.
- **Packed in the helper that unpacks the files**, so that the game does not stand still. The heights stay as they are: one value for 16 square metres, 2 MB.
- **`GameMap` packs whole pictures itself** if it gets them, as tests and the preview of the map have them. The game only hands over squares.
- **Only three channels can be asked for.** Two places asked for a fourth one, which was the transparency of the picture and always 255. They no longer do, and the type check now forbids it.

## Risks / Trade-offs

- [Each lookup takes one step more] → the browser test measures the time for each frame, and the painting of the ground is measured before and after: it takes about a tenth longer (5.7 and 6.4 seconds for the same 64 pieces), in the helper beside the game, and the pictures are equal to the last byte.
- [While unpacking, both forms exist for a moment] → one picture is packed after the other, and the whole one is given back at once.
