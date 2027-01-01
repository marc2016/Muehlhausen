# Spec Delta

## ADDED Requirements

### Requirement: Player drives carriages with horses

The game SHALL have an open carriage and a covered wagon with two horses each, and a small carriage with one horse. The player SHALL be able to get onto the box and drive them anywhere where other vehicles can go, also on tracks and fields. The horses SHALL move their legs while the carriage moves and stand still while it stands. Horses and carriage SHALL always point to the same direction.

#### Scenario: Drive a carriage

- **WHEN** the player stands beside a carriage and presses E or the button "Aufsteigen"
- **THEN** they sit on the box with the reins and drive it like other vehicles

#### Scenario: Neigh

- **WHEN** the player drives a carriage and presses H or the button "Wiehern"
- **THEN** the horses neigh

#### Scenario: Another player rides along

- **WHEN** another player gets on while a carriage stands that the player drives
- **THEN** they are seen on the bench of the open carriage, or beside the driver on the others

### Requirement: Open carriage has runners in the snow

The open carriage SHALL have runners instead of wheels while snow lies.

#### Scenario: Snow lies

- **WHEN** snow lies in the village
- **THEN** the open carriage stands and drives on runners, and leaves their lines in the snow
