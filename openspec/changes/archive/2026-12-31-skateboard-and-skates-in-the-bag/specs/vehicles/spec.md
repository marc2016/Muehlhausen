## ADDED Requirements

### Requirement: Helmets

The character SHALL wear a helmet on skateboards, inline skates and bicycles and in go-karts, and SHALL take it off when getting off. Other players SHALL see it.

#### Scenario: Get on a bicycle

- **WHEN** a player with a hat gets on a bicycle
- **THEN** the character wears a helmet instead of the hat until it gets off

## MODIFIED Requirements

### Requirement: Player rides bicycles and skateboards

The game SHALL have bicycles, skateboards and inline skates that the player gets on and off like a vehicle, and the player SHALL stay visible on them. On streets all SHALL be faster than sprinting and slower than a car.

#### Scenario: Ride a bicycle

- **WHEN** the player gets on a bicycle and rides
- **THEN** the character sits on it and the pedals turn

#### Scenario: Ride inline skates

- **WHEN** the player puts on inline skates and rides
- **THEN** the character pushes off with one leg after the other

#### Scenario: Turn around

- **WHEN** the player chooses the opposite direction on a bicycle
- **THEN** it turns around instead of going backwards
