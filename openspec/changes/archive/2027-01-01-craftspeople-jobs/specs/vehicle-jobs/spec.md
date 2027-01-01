## ADDED Requirements

### Requirement: Jobs of the craftspeople

The driver of a van SHALL be offered to mend a fence, a street lamp, a roof or a burst pipe, in turn. Each SHALL be mended on foot, stroke by stroke, with the van nearby, and SHALL be paid with 10 Taler. Players SHALL not be sent where the craftspeople of the village come soon.

#### Scenario: Mend a roof

- **WHEN** a player has taken on a job for a roof, gets out at the house and presses the button
- **THEN** a ladder is put up, the player stands on the roof and lays tiles with each further press, and is paid once the roof is closed

#### Scenario: Van too far away

- **WHEN** a player wants to begin and the van is too far away
- **THEN** the player is told to drive it closer, and nothing is mended

#### Scenario: Walk away

- **WHEN** a player on a ladder or a roof walks on
- **THEN** they are on the ground again, and what is mended stays so
