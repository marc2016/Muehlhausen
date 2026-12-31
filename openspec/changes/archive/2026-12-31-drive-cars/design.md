# Design

## Context

The map preview has a car that moves freely in every direction but is only drawn in four. See proposal.md for the motivation.

## Goals / Non-Goals

**Goals:** driving that is fun with keys and with a finger; a base for further vehicles.

**Non-Goals:** traffic, passers-by that react to cars (#14), other players (#4), zooming out (#8).

## Decisions

### Steer towards a direction

The arrow keys or the finger say where to go, as on foot, and the car turns there in a curve. Steering relative to the car (left, right, throttle) was rejected: it is hard with a finger, and the player would have to learn a second way to move. The direction behind the car brakes and then goes backwards; once backwards, the car stays so until the direction is clearly in front. A car whose front is stuck backs off by itself when the way leads to the side.

### Models of small cubes

Four pictures are not enough for a car that turns, and later a trailer has to follow at any angle. A vehicle is therefore a small function that names the material at a point, sampled in cubes of half a unit, one pixel wide. From it each of the 32 directions is drawn when first needed, with the same view as the houses: the ground from above, heights up the screen. Drawing one takes about 15 ms and is done once for each colour.

### Obstacles

A car asks the map about points on its edge that lie at most one metre apart, so that no post slips through. Vehicles are obstacles for each other and for the player on foot. At an obstacle the car tries to slide along it before it stops.

### Parked cars are not part of the map

The game takes the cars out of the map's things when it loads and creates vehicles in their place, so the map files stay as they are. Cars in front of garages follow from the position of the garage and are the same in every game.

## Risks / Trade-offs

- [The path Mühlpfad is too narrow for a car in some places] → It is a footpath in reality; all streets have room.
- [Several players will want the same car] → A vehicle is only its position, direction and speed, which the server can hold later.
