## ADDED Requirements

### Requirement: Maps use large screens

On large screens the map of the village SHALL use the width of the screen and show a part of the village around the player, SHALL be movable to every other part, and SHALL be able to show the whole village at once. The mini map SHALL show more of the surroundings there than on phones.

#### Scenario: Open the map on a computer

- **WHEN** a player opens the map of the village on a large screen
- **THEN** it is wide and shows the surroundings of the player

#### Scenario: Move the map

- **WHEN** the player turns the wheel or drags the map
- **THEN** other parts of the village come into view and no place is chosen

#### Scenario: Look for a place in the list

- **WHEN** the player chooses a place from the list that is out of view
- **THEN** the map moves there

#### Scenario: See everything

- **WHEN** the player clicks "Ganzes Dorf"
- **THEN** the whole village is visible at once
