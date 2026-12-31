# Spec Delta

## MODIFIED Requirements

### Requirement: Vehicles sound like what they are

An engine SHALL be heard starting when the player gets into a vehicle with an engine that nobody drives, SHALL run while the player sits in it, and SHALL be heard stopping when the player gets out. It SHALL follow the speed, SHALL fall back with each gear if it has gears, and SHALL sound stronger while the vehicle speeds up. Bicycles and skateboards SHALL have no engine sound.

#### Scenario: Speed up

- **WHEN** the player speeds up in a car
- **THEN** the pitch of the engine rises in each gear and falls back when the gear changes

#### Scenario: Ride along

- **WHEN** the player gets into the vehicle of another player
- **THEN** its engine is heard running without being started

## ADDED Requirements

### Requirement: Tyres and brakes can be heard

Tyres SHALL squeal in fast bends and when the player brakes hard on a street. The wheels SHALL sound different on gravel, grass, snow and wet streets. Buses and trucks SHALL let air off when they stop, and large vehicles SHALL beep while they go backwards.

#### Scenario: Fast bend

- **WHEN** the player drives a car through a tight bend at high speed on a street
- **THEN** the tyres squeal

#### Scenario: Back up with a bus

- **WHEN** the player drives a bus backwards
- **THEN** a warning beeps until it stops

### Requirement: Vehicles of others can be heard

Vehicles with an engine that villagers, the post, the services or other players drive SHALL be heard near the player, louder the closer they are and from the side on which they are. At most four of them SHALL be heard at once. The horns of villagers SHALL be heard.

#### Scenario: A car drives by

- **WHEN** a car drives past the player from left to right
- **THEN** its engine becomes louder and then softer, and moves from the left to the right

#### Scenario: Go inside

- **WHEN** the player goes into a house
- **THEN** no vehicle is heard any more
