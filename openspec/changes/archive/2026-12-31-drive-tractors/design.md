# Design

## Context

Vehicles steer towards a direction and are drawn from models of small cubes (see the archived change drive-cars).

## Goals / Non-Goals

**Goals:** a trailer that behaves as expected and is fun without practice.

**Non-Goals:** farm work, several trailers in a row, trailers behind cars.

## Decisions

### The axle follows the hitch

The drawbar has a fixed length. When the tractor has moved, the axle of the trailer is pulled or pushed along the line to the hitch. This alone gives the late turn and the shorter way through a curve. The tractor moves only if there is room for both.

### Help with going backwards

By hand a trailer folds up quickly when it is pushed. The direction backwards is therefore the one in which the trailer should go, and the tractor steers against it by itself. Turning this over to the player was rejected, because the arrow keys give a direction, not a steering wheel.

### Hitch from the seat

The button appears when the tractor stands with its rear within 3.5 metres of the drawbar, and the trailer then moves the last bit. Getting off for it was rejected as needless effort.

### Where they stand

In front of barns, by a rule that gives the same result in every game, and one pair on the lawn near the start.

## Risks / Trade-offs

- [Farmyards are narrow] → A tractor or a trailer is left out where it has no room.
