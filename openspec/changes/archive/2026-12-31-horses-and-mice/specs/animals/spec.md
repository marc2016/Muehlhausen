## ADDED Requirements

### Requirement: Horses stand on some pastures

Some pastures SHALL have horses instead of cows, and horses SHALL NOT leave the meadow.

#### Scenario: Meet a horse

- **WHEN** the player comes near a horse
- **THEN** the horse comes to the player as far as it can get

#### Scenario: Pet a horse

- **WHEN** the player stands beside a horse and chooses to pet it
- **THEN** the horse stays, and a heart appears above it

### Requirement: Mice live in the village

Mice SHALL live at barns and at some houses. There SHALL NOT be rats.

#### Scenario: Walk up to a mouse

- **WHEN** the player walks up to a mouse that does not know them
- **THEN** the mouse scurries away

#### Scenario: Wait for a mouse

- **WHEN** the player stands still near a mouse for a moment
- **THEN** the mouse comes closer and can be petted
