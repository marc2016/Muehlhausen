## MODIFIED Requirements

### Requirement: Fishing

At a stream or pond the player SHALL be able to cast the line. A fish near the float SHALL swim to it, and the player SHALL catch that fish by pulling when it bites. Where fish are near, they SHALL bite sooner. The bag SHALL count each kind.

#### Scenario: A fish bites

- **WHEN** the float goes under and the player presses the button in time
- **THEN** the game names the fish and the bag counts it

#### Scenario: Cast next to a carp

- **WHEN** the float lands next to a carp and the player pulls when it bites
- **THEN** the carp is caught and no longer in the pond

#### Scenario: Too late

- **WHEN** the player does not pull in time
- **THEN** the fish swims away and the line stays out

#### Scenario: No water

- **WHEN** the player casts far from water
- **THEN** the game says that this needs water
