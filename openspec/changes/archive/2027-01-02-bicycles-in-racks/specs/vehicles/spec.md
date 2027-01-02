# vehicles Specification Delta

## MODIFIED Requirements

### Requirement: Player rides bicycles and skateboards
The game SHALL have bicycles, skateboards and inline skates that the player gets on and off like a vehicle, and the player SHALL stay visible on them. On streets all SHALL be faster than sprinting and slower than a car. A bicycle SHALL stand ready at every bicycle rack of the map.

#### Scenario: Ride a bicycle
- **WHEN** the player gets on a bicycle and rides
- **THEN** the character sits on it and the pedals turn

#### Scenario: Ride inline skates
- **WHEN** the player puts on inline skates and rides
- **THEN** the character pushes off with one leg after the other

#### Scenario: Turn around
- **WHEN** the player chooses the opposite direction on a bicycle
- **THEN** it turns around instead of going backwards

#### Scenario: Take a bicycle from a rack
- **WHEN** the player comes to a bicycle rack, such as the one of a station, when the game starts
- **THEN** a bicycle stands at it that the player can get on and ride away, and none is only drawn
