# traffic Specification

## Purpose

Defines the cars that villagers drive, when they stop and how the player can have one.

## Requirements

### Requirement: Villagers drive through the village
Near the player villagers SHALL drive cars along the streets on the right-hand side, fewer at night. They SHALL drive around parked vehicles and stop for red lights, for trains and for each other. They SHALL appear and disappear only out of sight.

#### Scenario: A car is parked on the street
- **WHEN** a car comes up to a parked one and nobody comes the other way
- **THEN** it drives around it

### Requirement: Cars stop for people
Cars SHALL stop for people and animals in their way without touching them, and SHALL wait as long as a player stands on the street in front of them.

#### Scenario: The player stands on the street
- **WHEN** the player stands on the street and a car comes
- **THEN** it stops a few steps in front of the player and goes on once the street is free

### Requirement: The player can have a car that somebody drives
At a car that a villager drives the player SHALL be able to get in. The driver SHALL be asked, stop, get out and walk on by themselves; then the player gets in.

#### Scenario: Asking for a car
- **WHEN** the player presses the button to get in beside such a car
- **THEN** both exchange a friendly word, the driver gets out beside it, and the player sits in the car

#### Scenario: The player walks away
- **WHEN** the player has left before the driver is out
- **THEN** the car stays parked and can be taken later

#### Scenario: Others see it
- **WHEN** a player drives such a car
- **THEN** the other players see that player in it
