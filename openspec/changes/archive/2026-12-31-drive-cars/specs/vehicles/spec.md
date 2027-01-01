# vehicles Specification

## Purpose

Defines which vehicles there are, how a player gets in and out, and how vehicles move on the map.

## ADDED Requirements

### Requirement: Player gets into cars

The game SHALL let a player on foot get into any car within reach, by key and by a button on the screen, and SHALL show the button only when there is something to do.

#### Scenario: Get in

- **WHEN** the player stands beside a parked car and presses E or the button
- **THEN** the character sits in the car and the keys or the finger now drive it

#### Scenario: No car near

- **WHEN** no car is within reach
- **THEN** no button is shown

### Requirement: Player gets out again

The game SHALL let the player leave the car. A moving car SHALL brake first, and the player SHALL never end up inside an obstacle.

#### Scenario: Get out beside a wall

- **WHEN** the player gets out and the driver's side stands against a wall
- **THEN** the character appears on another side that is free

### Requirement: Cars drive like cars

A car SHALL turn only while it moves, in a curve, SHALL be faster than walking and slower off the streets than on them, and SHALL be able to go backwards.

#### Scenario: Turn around a corner

- **WHEN** the player drives and chooses another direction
- **THEN** the car follows a curve and is shown in the direction it points to

#### Scenario: Opposite direction

- **WHEN** the player chooses the direction behind the moving car
- **THEN** it brakes and then goes backwards

### Requirement: Obstacles stop cars

Buildings, fences, trees, water, other vehicles and the edge of the map SHALL stop a car, and the player SHALL always be able to drive away again.

#### Scenario: Hit a house

- **WHEN** a car drives against a house
- **THEN** it stops there and can go back

### Requirement: Cars stand in the village

Cars SHALL stand in car parks, in front of garages and near the place where the game starts, without blocking the streets.

#### Scenario: Start the game

- **WHEN** a player starts the game
- **THEN** a car is only a few steps away
