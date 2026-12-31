# finds Specification

## Purpose

Defines what players can find in the village and what their bag shows.

## Requirements

### Requirement: Things lie in the village
The game SHALL place findable things all over the village at the same places for every player, and every one SHALL be reachable on foot.

#### Scenario: Pick something up
- **WHEN** a player walks over a thing
- **THEN** it disappears from the map, the game says what it was, and it is in the bag

#### Scenario: Another player comes later
- **WHEN** another player comes to the same place
- **THEN** that player still finds the thing there

### Requirement: Bag
The player SHALL be able to open a bag that shows what they carry, how many Taler they have, which kinds of things they have found and how many of each, and how many errands they have done.

#### Scenario: Open the bag
- **WHEN** the player presses the button of the bag or one of the keys Q and I
- **THEN** the bag opens, and kinds not found yet are shown as unknown

#### Scenario: Close the bag
- **WHEN** the player presses the button or the key again or Escape, or clicks or taps beside the bag
- **THEN** the bag closes and the game goes on

### Requirement: Buried treasures

Twelve treasures SHALL be buried in the village for each player. The metal detector SHALL also find them, and the shovel SHALL dig them up. The bag SHALL show how many of each kind were dug up, and another one SHALL then be buried elsewhere.

#### Scenario: Find a treasure

- **WHEN** the metal detector is right above a treasure
- **THEN** the game says that something is buried here

#### Scenario: Dig it up

- **WHEN** the player digs there
- **THEN** the game names the treasure and the bag counts it
