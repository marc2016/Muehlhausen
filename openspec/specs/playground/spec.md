# playground Specification

## Purpose

Play on the swings, the slide and the other pieces of the playground in Uelzen, alone, with others and with the children of the village.

## Requirements

### Requirement: Play on the playground

On swings, seesaw, roundabout, spring riders, slide and the hut on stilts of a playground the player SHALL be able to play with one button and to get off again with a button or by walking away. Each seat SHALL hold one figure. Other players SHALL see it.

#### Scenario: Swing

- **WHEN** the player stands at a free swing and presses "Schaukeln"
- **THEN** the character sits on it and swings ever higher until it gets off

#### Scenario: Go down the slide

- **WHEN** the player presses "Rutschen" at the ladder
- **THEN** the character climbs up, slides down and stands at the lower end

### Requirement: Children play on the playground

By day and without rain, children of the village SHALL play on the playground. They SHALL leave at least one free seat of every kind, and one SHALL sit on the seesaw. They SHALL NOT appear or vanish in view.

#### Scenario: Alone at the seesaw

- **WHEN** a player without company presses "Wippen" at the seesaw by day
- **THEN** a child on the other end seesaws with them
