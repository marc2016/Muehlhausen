## ADDED Requirements

### Requirement: A picture that was begun is finished

The game SHALL finish and show the picture that it has begun for a vehicle before it begins the next one for it, so that a vehicle that turns faster than its pictures are drawn still turns. A carriage, its pole and its horses SHALL do so together.

#### Scenario: A helicopter turns in a circle

- **WHEN** the player flies a helicopter and turns without a pause
- **THEN** it is shown in new directions again and again, at most a few frames behind

#### Scenario: A carriage trots around a bend

- **WHEN** the player drives a carriage around a bend while the horses trot
- **THEN** the carriage and its horses turn with it

### Requirement: Vehicles without a picture come first

In each frame the game SHALL first draw pictures for vehicles in view of which nothing is shown yet, and the driven vehicle SHALL leave a part of the time to the others.

#### Scenario: Driving into a street with parked cars

- **WHEN** the player drives and steers into a street where cars stand
- **THEN** the cars appear while the player's own vehicle keeps turning

### Requirement: Pictures are drawn ahead

With the time that is left the game SHALL draw the pictures of the driven vehicle in the directions next to its own, and those of vehicles that are about to come into view. The shapes of the kinds of vehicles SHALL be worked out beside the game where the browser allows it, and by the game itself otherwise.

#### Scenario: Standing in a car for a moment

- **WHEN** the player has sat in a car for some seconds and then steers
- **THEN** the car turns at once

### Requirement: Slow devices get as many pictures

The time for pictures of vehicles in a frame SHALL grow with the time that the frame before took, up to a limit, so that a device that shows fewer frames does not draw fewer pictures in a second.

#### Scenario: A phone that shows thirty frames in a second

- **WHEN** the game runs at half the usual rate
- **THEN** each frame has about twice the time for pictures of vehicles
