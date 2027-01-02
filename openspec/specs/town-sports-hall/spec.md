# town-sports-hall Specification

## Purpose

Defines the sports hall in Unna: how it is recognised and what is inside.

## Requirements

### Requirement: The sports hall of Unna is recognisable

The building beside the school in Unna SHALL look like a sports hall, with its name on the front and an entrance of glass. It SHALL be among the places on the map. It SHALL NOT change the number of any building.

#### Scenario: See it from outside

- **WHEN** the player stands in front of the building
- **THEN** they see the word SPORTHALLE, the shapes of players and the entrance

### Requirement: One can go into the sports hall

The player SHALL be able to walk in through the glass doors and around the hall. During training hours a trainer and players SHALL be there, and at night nobody.

#### Scenario: Visit in the morning

- **WHEN** the player walks into the door at ten on a weekday
- **THEN** they stand in the hall, in which people train, and leave it through the same door

#### Scenario: Visit at night

- **WHEN** the player walks in at eleven in the evening
- **THEN** the hall is empty
