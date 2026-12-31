## ADDED Requirements

### Requirement: Buried treasures

Twelve treasures SHALL be buried in the village for each player. The metal detector SHALL also find them, and the shovel SHALL dig them up. The bag SHALL show how many of each kind were dug up, and another one SHALL then be buried elsewhere.

#### Scenario: Find a treasure

- **WHEN** the metal detector is right above a treasure
- **THEN** the game says that something is buried here

#### Scenario: Dig it up

- **WHEN** the player digs there
- **THEN** the game names the treasure and the bag counts it
