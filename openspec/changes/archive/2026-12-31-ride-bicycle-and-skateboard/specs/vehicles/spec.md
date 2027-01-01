## ADDED Requirements

### Requirement: Player rides bicycles and skateboards

The game SHALL have bicycles and skateboards that the player gets on and off like a vehicle, and the player SHALL stay visible on them. On streets both SHALL be faster than walking and slower than a car.

#### Scenario: Ride a bicycle

- **WHEN** the player gets on a bicycle and rides
- **THEN** the character sits on it and the pedals turn

#### Scenario: Turn around

- **WHEN** the player chooses the opposite direction on a bicycle
- **THEN** it turns around instead of going backwards

### Requirement: Skateboard can jump

The player SHALL be able to jump with a skateboard by key and by button, and SHALL NOT get off in the air.

#### Scenario: Jump

- **WHEN** the player presses the space bar on a skateboard
- **THEN** the skateboard and the character leave the ground for a moment while the shadow stays on it
