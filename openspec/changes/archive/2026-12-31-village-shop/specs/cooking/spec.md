## MODIFIED Requirements

### Requirement: Pantry

The bag SHALL show the food the player has. The pantry SHALL be kept with the saved game. Food bought in the village shop and a fish caught with the rod SHALL go into the pantry.

#### Scenario: Buy food

- **WHEN** the player buys milk in the village shop
- **THEN** the bag shows one more milk

#### Scenario: Pitch with an empty pantry

- **WHEN** the player pitches a tent and has no food
- **THEN** the pantry stays empty, and the game says that the village shop sells food
