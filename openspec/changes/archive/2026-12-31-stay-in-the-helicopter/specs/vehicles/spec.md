## MODIFIED Requirements

### Requirement: Player flies helicopters

The game SHALL have a police helicopter and a rescue helicopter that the player gets into like a car. In the air nothing on the ground SHALL be in their way, and they SHALL stay over the map. Nothing on the ground SHALL end a flight.

#### Scenario: Fly over a house

- **WHEN** the player takes off by key, by button or by pushing a direction, and flies towards a house
- **THEN** the helicopter flies over it and its shadow falls below it

#### Scenario: Seen by others

- **WHEN** another player flies a helicopter
- **THEN** it is shown in the air with its rotor turning

#### Scenario: Fly over people and animals

- **WHEN** the player flies low or hovers over passers-by or animals
- **THEN** the player stays in the helicopter and goes on flying
