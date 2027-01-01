# own-patch Specification

## Purpose

Defines how players grow vegetables in a patch of their own and sell what the farm gives.

## Requirements

### Requirement: Every player has a patch
Beside the dairy farm every player SHALL have a patch with a row each of tomatoes, carrots, lettuce and pumpkins. What grows there SHALL be kept in the saved game and SHALL be seen by this player only.

#### Scenario: Sow a row
- **WHEN** the player stands at an empty row and chooses to sow
- **THEN** seeds lie in it, and it can be watered

### Requirement: Rows grow with water
A row SHALL grow overnight after each day on which it was watered, by the player or by rain while they are in the village. After three such days it SHALL be ripe. Without water it SHALL wait and not wither.

#### Scenario: Harvest
- **WHEN** a row was watered on three days and the next day has come
- **THEN** the player can harvest five pieces into the bag, and the row is empty again

#### Scenario: Forgotten for a while
- **WHEN** nobody watered a row for a week
- **THEN** it is as far as before and can be watered

### Requirement: The farm shop buys what the farm gives

The counter of the farm shop at the dairy farm SHALL buy vegetables, eggs and milk, piece by piece or all at once. It SHALL never pay more than the village shop asks.

#### Scenario: Sell everything

- **WHEN** the player chooses "Alles verkaufen" at the counter
- **THEN** all of it is gone from the bag and the Taler are added
