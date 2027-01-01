## ADDED Requirements

### Requirement: Player drives emergency vehicles

The game SHALL have a patrol car, a police van, an ambulance and a car of the emergency doctor, spread over the village. They SHALL have blue lights and a siren that work like those of a fire engine.

#### Scenario: Drive with blue lights

- **WHEN** the player gets into the ambulance and presses L or the button
- **THEN** its blue lights flash in turn until they are switched off

### Requirement: Player flies helicopters

The game SHALL have a police helicopter and a rescue helicopter that the player gets into like a car. In the air nothing on the ground SHALL be in their way, and they SHALL stay over the map.

#### Scenario: Fly over a house

- **WHEN** the player takes off by key, by button or by pushing a direction, and flies towards a house
- **THEN** the helicopter flies over it and its shadow falls below it

#### Scenario: Seen by others

- **WHEN** another player flies a helicopter
- **THEN** it is shown in the air with its rotor turning

### Requirement: Helicopters land only where there is room

A helicopter SHALL land only where all the ground below it is free, and nobody SHALL get out in the air.

#### Scenario: Land on a roof

- **WHEN** the player wants to land or get out above a house
- **THEN** the helicopter stays in the air and the button says that there is no room

#### Scenario: Land on a meadow

- **WHEN** the player presses E above a free meadow
- **THEN** the helicopter lands and the player gets out

#### Scenario: Player is gone in the air

- **WHEN** a player leaves the game while they fly
- **THEN** the helicopter stands on its pad again
