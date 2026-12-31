# motorhomes Specification

## Purpose

Defines the motorhomes and camper vans that players can drive and live in.

## Requirements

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

### Requirement: Live in a motorhome
A motorhome SHALL have a bed, a bath, a kitchen, a table with benches and the seats of the driver, and SHALL be lit by lamps at night. The player SHALL be able to sleep in the bed, with the same effect as in a tent, to cook at the hob what can be cooked on a camping stove without having one, to sit down at the table, and to drive off from the seats.

#### Scenario: Sleep
- **WHEN** the player lies down in the bed
- **THEN** they are seen asleep in it, and after a few seconds they are rested

#### Scenario: Cook
- **WHEN** the player has the food for a dish and chooses it at the hob
- **THEN** it is ready after a few seconds, and the food is used up

#### Scenario: Drive off
- **WHEN** the player uses the seats at the front
- **THEN** the village appears, and they sit at the wheel

#### Scenario: Small screen
- **WHEN** the motorhome is wider than the screen
- **THEN** the view follows the player

### Requirement: Go into a camper van
The player SHALL get into the small camper vans in the same ways as into a motorhome, but not while one stands on a tow truck. Inside there SHALL be a bed to sleep in, a kitchen to cook in and the seats of the driver, from which one drives off. One camper van SHALL stand near the start.

#### Scenario: Into the van
- **WHEN** the player stands beside an empty camper van and presses the button to go in
- **THEN** a small inside with a bed, a kitchen and the seats of the driver appears

#### Scenario: On a tow truck
- **WHEN** a camper van stands on the bed of a tow truck
- **THEN** nobody gets into it
