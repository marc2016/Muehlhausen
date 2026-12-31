# Design

## Context

Where a train is follows from the time alone. The server knows nothing about trains.

## Goals / Non-Goals

**Goals:** riding along without any new message, and the same picture for all players.

**Non-Goals:** walking about inside a moving train, tickets, trains that wait, waiting passengers.

## Decisions

### A ride is a place in a train

A ride keeps only the line of the timetable and how far behind the front of the train the player sits. The place on the map follows from the time in each frame. If something else has moved the player meanwhile, such as teleporting, the ride is over.

### Others recognise a rider by the place

A train moves everybody off its track, so whoever is on the middle of the track within a train rides along. Other games therefore hide the figure without being told. As news from others is a bit old, the train counts as somewhat longer at its rear.

### Only the loop

The other regional trains leave the map. The loop is the one that leads somewhere.

### Loaded again on the platform

As with boats, the saved place is the last one on foot, so that nobody starts on the track.
