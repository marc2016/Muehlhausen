## ADDED Requirements

### Requirement: Far from every train costs nothing

Whether a vehicle has to get out of the way of a train, and whether a gate has to close, SHALL be decided by one distance to each train wherever no train is near. Nothing that a train reaches SHALL be ruled out by this.

#### Scenario: No train is near

- **WHEN** no train is within its own length and a margin of a vehicle or a gate
- **THEN** the vehicle or gate is not measured against the track

#### Scenario: A train arrives

- **WHEN** a train comes to a crossing with a car standing on the track
- **THEN** the gates close in time and the car is moved off the track as before
