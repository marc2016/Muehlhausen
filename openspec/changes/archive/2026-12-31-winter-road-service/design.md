# Design

## Context

Snowfall follows from the time alone (`snow.ts`), and so do the trains (`trains.ts`). The ground is drawn once per piece and then kept.

## Goals / Non-Goals

**Goals:** snow that grows and is cleared lane by lane, the same for all players, without a message from the server.

**Non-Goals:** slippery streets, driving the vehicles oneself, snow that grows on grass and roofs.

## Decisions

### One round through all streets

The way leads over every connected paved street once in each direction, always on the right. At each junction every way in is joined to a way out, first the next one around; the closed rounds that this gives are then joined to one by swapping ways out, which avoids turning around in a junction. It is worked out from the map when the game starts, so a new map needs no new way.

Several vehicles follow each other on this round with the same time between them. So when a place was last cleared follows from the time alone.

### The round fits the timetable of the trains

The time between two vehicles is a multiple of the period of the trains. So each vehicle meets the level crossing at the same point of the timetable, and the round has a pause in front of it where a train would be in the way.

### Snow on a place is what fell since it was cleared

How much has fallen is the sum of the snowfall since then, less some seconds in which the salt works. No state has to be kept or sent, and whoever joins later sees the same.

### The snow is a layer of its own above the streets

Each pixel of a street has a threshold; it is white once enough has fallen. Pieces in view are drawn again every two seconds, and more often where a vehicle is. Drawing the ground itself again would take far longer.

### Waiting for a player

Each vehicle has a delay, which grows while a player is in front of it and shrinks afterwards. The snow takes the delay into account. After a minute the vehicle goes on and moves the player aside, so that nobody can stop the service for good.

## Risks / Trade-offs

- [A vehicle that waits for one player is late only in that player's game] → It drives a little faster until it is back in its timetable, so the difference lasts some minutes at the most.
- [The way in narrow streets leaves no room for two vehicles] → They drive through each other there; with four on the whole map this is rare.
