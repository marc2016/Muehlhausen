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

### Requirement: View widens with the speed
While the player drives, the view SHALL widen gradually as the vehicle gets faster and SHALL narrow again, more slowly, as it gets slower. It SHALL start from the step the player chose and SHALL NOT go beyond the furthest step.

#### Scenario: Drive off
- **WHEN** the player speeds up in a car
- **THEN** the view glides out and shows more of the way ahead

#### Scenario: Slow down
- **WHEN** the vehicle stops or the player gets out
- **THEN** the view glides back to the step the player chose

#### Scenario: On foot
- **WHEN** the player walks or sprints
- **THEN** the view keeps its width

### Requirement: Pixels stay sharp
At every step one pixel of the picture SHALL cover a whole number of pixels of the screen, and all pixels SHALL have the same size. While the view is widened by the speed, the edges of the pixels SHALL be smoothed instead, so that they do not flicker.

#### Scenario: Zoom out on a phone
- **WHEN** a player with a high-resolution screen zooms out
- **THEN** no part of the map is blurred

#### Scenario: Stop after a fast drive
- **WHEN** the view is back at the step the player chose
- **THEN** the pixels are as sharp as before the drive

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
