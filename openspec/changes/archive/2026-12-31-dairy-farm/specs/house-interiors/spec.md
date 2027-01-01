## MODIFIED Requirements

### Requirement: Homes are open, other buildings are closed

Every house with a visible front door SHALL be open to the player. The cow barn of the dairy farm SHALL be open, too. Garages, other barns, halls and named public buildings SHALL stay closed.

#### Scenario: Walk against a garage

- **WHEN** the player walks against the gate of a garage
- **THEN** the character stops in front of it

#### Scenario: Visit the cows

- **WHEN** the player walks into the open gate of the cow barn
- **THEN** the inside of the barn appears, with the player in the alley between the cows
