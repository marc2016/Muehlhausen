# Design

## Context

A vehicle is a model of small cubes, its size and speed, and a place on the map. Blue lights are the first thing on a vehicle that is switched.

## Goals / Non-Goals

**Goals:** two large vehicles that can be told apart from afar, and blue lights that everyone sees.

**Non-Goals:** passengers, a timetable, fires, water.

## Decisions

### Blue lights change the colours, not the shape

Both lamps have a material of their own. Flashing swaps the two tones, so no further model is needed. A soft glow is drawn with the other lights, stronger at night.

### Only a vehicle in use tells others about its lights

A ride carries `blue` while the lights are on. When the driver gets out, the vehicle keeps its last state in every game. Someone who comes later sees a parked engine without lights, as they see all parked vehicles at their first place.

### The new vehicles come last in the list

Games name a vehicle by its number. At the end of the list they do not change the numbers of the others.

## Risks / Trade-offs

- [A bus gets stuck in narrow streets] → It can always go back, and it has the wide streets to itself.
- [Flashing light] → Below two flashes a second, a small area.
