# hunger Specification

## Purpose

Defines how the character gets hungry, how the game shows it and what eating does.

## Requirements

### Requirement: The character gets hungry

While the player is in the village or in a house the character SHALL slowly get hungry, and after 45 minutes of play without food it SHALL be hungry. The game SHALL say so once. The character SHALL take no other harm than a shorter sprint. The hunger SHALL be kept in the saved game.

#### Scenario: Long walk

- **WHEN** the player plays for 45 minutes and eats nothing
- **THEN** a message says that the stomach growls, and the character can go on walking and driving as before

#### Scenario: Come back

- **WHEN** the player closes the game and opens it again the next day
- **THEN** the character is as hungry as before

### Requirement: Pretzels show the hunger

The game SHALL show five pretzels under the mini map that disappear by halves as the character gets hungry.

#### Scenario: Hungry

- **WHEN** the character is hungry
- **THEN** at most one pretzel is left, and the others show only their dark shape

### Requirement: Eating fills

Food SHALL fill pretzels, a meal more than a small thing, also what is made at a camp. Any food SHALL end the hunger; a drink alone SHALL fill only half a pretzel.

#### Scenario: Eat a pizza

- **WHEN** a hungry player eats a pizza
- **THEN** all five pretzels are there again

#### Scenario: Eat a biscuit

- **WHEN** a hungry player eats a biscuit
- **THEN** two pretzels are there, and the character can sprint as long as usual
