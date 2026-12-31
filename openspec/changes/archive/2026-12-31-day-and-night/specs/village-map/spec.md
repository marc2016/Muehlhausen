# Spec Delta

## MODIFIED Requirements

### Requirement: Season follows the date

The village SHALL show the season of the date in the village, which is the current date in Germany unless an admin set another, or the season that an admin chose.

#### Scenario: Play in January

- **WHEN** a player opens the game in January
- **THEN** snow lies on the village and the place sign says "Winter"

#### Scenario: The season changes during the game

- **WHEN** the first of March begins in Germany while someone plays
- **THEN** the village changes to spring and the player stays in place

#### Scenario: An admin chose the season

- **WHEN** an admin chose summer and a player opens the game in January
- **THEN** the village looks like summer
