# map-view Specification

## Purpose

Defines how much of the map the player sees and how the player changes it.

## Requirements

### Requirement: Player zooms out and in

The game SHALL let the player zoom in steps with the mouse wheel, by key, with two fingers and, on large screens, by buttons, on foot and in a vehicle.

#### Scenario: See a whole field

- **WHEN** the player zooms out as far as possible
- **THEN** at least 300 metres are in view on the longer side of the screen

#### Scenario: End of the steps

- **WHEN** the nearest or the furthest step is reached
- **THEN** the button that leads further is disabled

### Requirement: Pixels stay sharp

At every step one pixel of the picture SHALL cover a whole number of pixels of the screen, and all pixels SHALL have the same size.

#### Scenario: Zoom out on a phone

- **WHEN** a player with a high-resolution screen zooms out
- **THEN** no part of the map is blurred

### Requirement: Wide views do not stop the game

The game SHALL keep reacting while a wide view is drawn, and SHALL never show empty space inside the map.

#### Scenario: Zoom out for the first time

- **WHEN** pieces of the view are not drawn yet
- **THEN** a simpler picture of the map is visible there and the player can go on moving

### Requirement: Many vehicles do not slow the start

The game SHALL look for places for animals without measuring the distance to vehicles that are far away.

#### Scenario: Village full of vehicles

- **WHEN** the game starts and hundreds of vehicles stand in the village
- **THEN** a vehicle far from a place is skipped without measuring its distance
- **AND** a place counts as blocked exactly when it lies on a vehicle
