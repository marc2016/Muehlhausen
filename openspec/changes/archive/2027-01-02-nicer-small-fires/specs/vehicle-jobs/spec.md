# Vehicle jobs

## MODIFIED Requirements

### Requirement: Jobs of the fire brigade

The driver of a fire engine SHALL be offered to rescue a cat from a tree and to put out a small fire. Both SHALL need the fire engine nearby. No house SHALL burn. The flames SHALL fit what burns: out of a bin they come through its opening.

#### Scenario: Rescue the cat

- **WHEN** the player stands at the tree with the fire engine nearby and puts up the ladder
- **THEN** they can fetch the cat, which climbs down unharmed

#### Scenario: Put out the fire

- **WHEN** the player sprays water on the fire several times
- **THEN** the flames get smaller each time until the fire is out

#### Scenario: The engine is too far away

- **WHEN** the player is at the tree or the fire without a fire engine nearby
- **THEN** the game says that it has to come closer

#### Scenario: A bin burns

- **WHEN** the player sees a burning bin
- **THEN** the flames rise from its opening, no wider than the bin, and the bin itself stays visible
