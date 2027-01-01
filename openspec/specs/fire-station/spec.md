# fire-station Specification

## Purpose

The fire station of Mühlhausen with its gate and its paved yard.

## Requirements

### Requirement: The fire station has a hall and a paved yard
The fire station SHALL have the plan and the roof of the aerial image and a paved yard in front of it that vehicles reach from the street. Building it SHALL NOT remove any building or change its number, and its rooms SHALL still be entered through its door.

#### Scenario: Look at the station
- **WHEN** the player comes along the Dreishofstraße
- **THEN** they see a hall with a large gate and a wide paved yard in front of it, without grass or flower beds

#### Scenario: Snow
- **WHEN** it is winter and snow lies in the village
- **THEN** the yard is mostly clear of snow

### Requirement: The gate opens
The gate SHALL roll up when the player on foot, or a vehicle that somebody drives, comes close, and close when nobody is there. It SHALL stay open while somebody or something is in its way. While it is closed nobody SHALL pass.

#### Scenario: Walk up to the gate
- **WHEN** the player walks up to the closed gate
- **THEN** it rolls up and shows the fire engine, which the player can get into and drive out

#### Scenario: Drive back in
- **WHEN** the player drives the fire engine into the garage, gets out and walks away
- **THEN** the gate closes, and the fire engine is inside
