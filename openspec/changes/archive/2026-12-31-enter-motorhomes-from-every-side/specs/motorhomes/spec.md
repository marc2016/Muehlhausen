## MODIFIED Requirements

### Requirement: Motorhomes in the village

The village SHALL have three motorhomes without real brands: one with a bed over the driver, a low one and a large one. The player SHALL be able to drive each of them; they SHALL be slower than most cars, and the large one the slowest. Each SHALL stand in its place on every day of the year, also while the Christmas tree stands in the village, and a test SHALL check it on the real map.

#### Scenario: Drive a motorhome

- **WHEN** the player gets into a motorhome as into a car
- **THEN** they drive it like any car

#### Scenario: Christmas tree

- **WHEN** the game starts in Advent
- **THEN** all three motorhomes stand in the village

### Requirement: Go into a motorhome

The player SHALL get into the back of a motorhome by walking against its door or against its back, by button and by key on every side of it, as long as nobody is in it, and from the wheel while it stands. No other player SHALL be able to drive it away meanwhile. Whoever leaves through the door SHALL stand in front of it, or beside the motorhome if there is no room.

#### Scenario: Through the door

- **WHEN** the player walks against the door of an empty motorhome
- **THEN** its inside appears, and the player stands behind the door

#### Scenario: From any side

- **WHEN** the player stands beside, in front of or behind an empty motorhome
- **THEN** a button lets them in

#### Scenario: Walk past

- **WHEN** the player walks along a motorhome without turning towards its door or its back
- **THEN** they stay outside

#### Scenario: From the wheel

- **WHEN** the player stops and chooses to go to the back
- **THEN** they stand behind the seats

#### Scenario: Another player has it

- **WHEN** another player is in the motorhome
- **THEN** the door does not open
