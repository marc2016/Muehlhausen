## MODIFIED Requirements

### Requirement: Players build their own figure

The game SHALL let a signed-in player without an avatar build one before the map opens: skin, eyes, beard and its colour, glasses, a mark in the face, hair, clothes, hat, earrings and scarf. It SHALL show the figure from all sides with every choice at once.

#### Scenario: New account

- **WHEN** somebody has registered
- **THEN** the builder opens, and after "Fertig" the game starts with that figure

#### Scenario: Not now

- **WHEN** a player puts it off
- **THEN** the game starts with the usual figure, and the builder opens again at the next visit

#### Scenario: Random figure

- **WHEN** a player presses the button for a random figure
- **THEN** the figure changes, and every part of it can still be changed

#### Scenario: Small phone

- **WHEN** the builder is open on a phone, upright or sideways
- **THEN** the figure and the buttons to finish are in view without scrolling

#### Scenario: Colour of the beard

- **WHEN** a player has chosen a beard
- **THEN** its colour can be chosen, and without a choice it is that of the hair

## ADDED Requirements

### Requirement: New choices leave built figures alone

When the game gets new choices, figures that were built before SHALL look as they did.

#### Scenario: Figure from before

- **WHEN** a player with an older avatar opens the game
- **THEN** the figure has none of the new things until the player chooses them
