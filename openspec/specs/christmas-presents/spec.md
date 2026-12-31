# christmas-presents Specification

## Purpose

Defines the presents that are lost on Christmas Eve and the flight with the sleigh of Father Christmas that finding them earns.

## Requirements

### Requirement: Lost presents on Christmas Eve
On 24 December, by the clock of the village, ten presents SHALL lie in the village where they can be reached on foot. Their places SHALL be the same for all players and change every year. A player on foot SHALL pick one up by walking to it. On other days there SHALL be none.

#### Scenario: Find a present
- **WHEN** a player walks to a present on 24 December
- **THEN** it is gone for this player, and a message says how many are missing

#### Scenario: Look for the next one
- **WHEN** a player opens the to-do list while presents are missing
- **THEN** it says how many are found and leads to the area of the nearest one

#### Scenario: Another day
- **WHEN** someone plays on 25 December
- **THEN** no presents lie in the village

### Requirement: Finding all presents earns a flight
Once a player has found all presents, the sleigh SHALL land near them, and they SHALL be able to fly it for five minutes in the air, once a year. Whoever gets out earlier SHALL be able to fly on during the same day.

#### Scenario: The last present
- **WHEN** a player picks up the last present
- **THEN** the sleigh comes down near them, and the maps show where it stands

#### Scenario: A break
- **WHEN** the player lands after two minutes and gets out
- **THEN** the sleigh waits, and they can fly for three more minutes

#### Scenario: Load the page again
- **WHEN** the player has used up the flight and loads the page again
- **THEN** the sleigh does not come again this year

### Requirement: The flight ends safely
When the time is over, the sleigh SHALL land by itself where there is room, and Father Christmas SHALL fly away in it. The player SHALL be warned before.

#### Scenario: Above a wood
- **WHEN** the time ends above trees
- **THEN** the sleigh flies to free ground, lands and lets the player out

### Requirement: Others see the flight
Other players SHALL see the sleigh with the player in it.

#### Scenario: A friend flies past
- **WHEN** another player flies the sleigh through the view
- **THEN** the sleigh is seen in the air with that player in it
