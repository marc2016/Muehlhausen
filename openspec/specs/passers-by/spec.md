# passers-by Specification

## Purpose

Defines where people who are not players walk through the village and how they behave towards the player.

## Requirements

### Requirement: Passers-by walk through the village
While the player is among the houses, invented people SHALL walk along the streets nearby, on the pavement where there is one and otherwise at the side of the street.

#### Scenario: Stand at a village street
- **WHEN** the player stands at a street among houses for a while
- **THEN** people come past, and they walk at the side of the street

#### Scenario: Leave the village
- **WHEN** the player is in the fields, far from any house
- **THEN** no new passers-by appear there

### Requirement: Passers-by greet
A passer-by SHALL stop, turn to the player and greet when the player comes close, and SHALL then walk on.

#### Scenario: Meet someone
- **WHEN** the player comes close to a passer-by
- **THEN** a short German greeting appears above the passer-by, who walks on after a few seconds even if the player stays

### Requirement: Passers-by do not appear out of nowhere
After the map has opened, passers-by SHALL appear and disappear only outside the view.

#### Scenario: Watch a street
- **WHEN** the player watches a street
- **THEN** people enter and leave the picture only at its edge
