# Spec Delta

## ADDED Requirements

### Requirement: Walls look built in one piece

A garden wall, the wall of a bridge and a noise barrier SHALL each look like one wall from end to end, without lines between its pieces, and corners SHALL be closed. Walls that touch SHALL be of the same kind, and garden walls in different places SHALL be of different kinds.

#### Scenario: Look at a garden wall

- **WHEN** a player stands in front of a garden wall that runs at an angle or around a corner
- **THEN** its stones and its cover go on without seams, and only the wall as a whole has an outline

#### Scenario: Walk against a corner

- **WHEN** a player walks against the corner of a garden wall
- **THEN** the character does not get through

#### Scenario: Snow on a wall

- **WHEN** the season is winter
- **THEN** snow lies on top of the walls
