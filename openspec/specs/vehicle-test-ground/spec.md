# vehicle-test-ground Specification

## Purpose

A test ground with every vehicle of the game, for admins and for whoever finds the hidden way there.

## Requirements

### Requirement: Every vehicle is there

The test ground SHALL hold every kind of vehicle of the game, each on a place of its own with room around it, including kinds that are added to the game later. On each visit all SHALL stand in their places again.

#### Scenario: A new kind of vehicle

- **WHEN** a kind of vehicle is added to the game without naming a row for it
- **THEN** it stands on the test ground all the same

#### Scenario: Coming back

- **WHEN** a player has moved vehicles, leaves the test ground and comes back
- **THEN** all vehicles stand in their places again

### Requirement: Trying them out

Players SHALL be able to use the vehicles as in the village: drive, hitch trailers, fly helicopters, take boats onto the lake, skate on the rink and slide down the slope. A list SHALL name all vehicles and bring the player to the one they choose.

#### Scenario: Choosing from the list

- **WHEN** a player opens "Fahrzeuge" and taps on a name
- **THEN** they stand beside that vehicle and can get in

### Requirement: The way in for admins

Admins SHALL be able to open the test ground from their menu, wherever they are. Going back SHALL lead to where they were.

#### Scenario: From the menu

- **WHEN** an admin presses "Zum Testgelände" in the menu
- **THEN** the test ground opens, and "Zurück ins Dorf" leads back to where they were

### Requirement: The secret way in

A hatch hidden at the edge of the woods SHALL lead every player to the test ground. The maps SHALL NOT show it.

#### Scenario: Finding the hatch

- **WHEN** a player stands at the hatch and presses "Luke öffnen"
- **THEN** the test ground opens, and the way back leads to the hatch
