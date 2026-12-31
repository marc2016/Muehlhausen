# Design

## Context

Everything so far that a player changes belongs to their own saved game. A felled tree is the first thing that all players share and that outlives the connection.

## Goals / Non-Goals

**Goals:** eight uses for two tools with one button, the same village for all players, and trees that always come back.

**Non-Goals:** breaking tools, trading wood, felling hedges, digging up streets.

## Decisions

### Marks

A mark is a kind (`felled`, `hole`, `cleared`, `flower`, `tree`), a number for the sort, a place and the time it was made. Stages of growth follow from the age alone, so nothing has to be updated. The server sends ages and not times, so the clocks of the devices do not matter. Real time counts and not the clock of the village, which admins can change.

The server knows no map. It checks that a mark is close to the player who makes it, limits marks for each account and in total, and lets the oldest give way. The game ignores a felled tree where no tree stands.

A game sends marks only after the server has sent some (or an empty list), because an older server closes the connection on unknown messages. Without a server the game keeps the marks in the browser.

### One button that knows the place

The shovel clears snow on paved ground in winter, plants at a hole and digs everywhere else. The button says which.

### Trees of the map

The map keeps its trees and asks for the stage of each one. Pieces of the ground with the shade of a tree are drawn anew when it falls and when it is full grown.

### Treasures

The place and the kind follow from the number of the treasure and how often it was dug up, as with the errands. The saved game only holds twelve counts.

## Risks / Trade-offs

- [Someone fells the whole village] → 40 felled trees for each account; the oldest then stands again.
- [Someone plants everywhere] → 20 trees and 20 flowers for each account, none on roads, fields or doorsteps, and they do not block the way.
