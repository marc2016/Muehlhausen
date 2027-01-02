## ADDED Requirements

### Requirement: Closed gates stop vehicles

A closed gate of a level crossing SHALL stop every vehicle that a player drives towards the track, together with its trailer, and nothing SHALL be pushed through it. A vehicle that is between the gates, or under an arm that comes down, SHALL be able to leave.

#### Scenario: Drive at a closed gate

- **WHEN** a player drives at a gate that is down
- **THEN** the vehicle stops in front of it and can go on once the gate is open

#### Scenario: Caught on the track

- **WHEN** the gates close while a vehicle is between them
- **THEN** it can drive out past the gate
