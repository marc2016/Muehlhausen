# Spec Delta

## ADDED Requirements

### Requirement: Maps show other players

The mini map and the map of the village SHALL mark the other players where they are, also while they move, and SHALL remove the mark of a player who leaves.

#### Scenario: Look for somebody

- **WHEN** a player opens the map of the village while another player walks
- **THEN** the mark of the other player moves along

### Requirement: Maps show the goal of an errand

While the player has an errand, both maps SHALL mark its goal. A goal outside the mini map SHALL appear at the edge in its direction.

#### Scenario: Goal far away

- **WHEN** a player accepts an errand whose goal is outside the mini map
- **THEN** an arrow at the edge of the mini map shows the direction

#### Scenario: Errand done

- **WHEN** the player hands over what they carry
- **THEN** the arrow disappears
