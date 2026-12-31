# errands Specification

## Purpose

Defines how villagers give errands and how players complete them.

## Requirements

### Requirement: Villagers give errands

Three doors in the village SHALL be marked as long as the player has no errand, and the game SHALL show the direction and distance to the nearest of them. At such a door the player SHALL be able to accept or decline the errand.

#### Scenario: Accept an errand

- **WHEN** the player comes to a marked door and accepts
- **THEN** the thing to deliver is in the bag, and the game shows who gets it, in which street, how far away and in which direction

#### Scenario: Decline an errand

- **WHEN** the player declines
- **THEN** the question disappears until the player comes back to the door

### Requirement: Errands are delivered at the door

The destination of an errand SHALL be marked, and reaching it SHALL complete the errand.

#### Scenario: Deliver

- **WHEN** the player arrives at the destination with the thing
- **THEN** the villager says thanks, the thing leaves the bag, the count of errands rises by one and a new errand takes the place of the old one

#### Scenario: Give up

- **WHEN** the player gives the errand back in the bag
- **THEN** the thing leaves the bag and the errand is offered again
