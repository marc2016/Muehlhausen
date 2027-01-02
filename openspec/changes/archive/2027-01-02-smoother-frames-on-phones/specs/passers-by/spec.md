## MODIFIED Requirements

### Requirement: Passers-by do not slow down the game
However many passers-by there are, they SHALL look for their ways one after the other, and the search SHALL be spread over as many frames as it needs, so that it takes only a small, fixed share of each.

#### Scenario: Several need a new way
- **WHEN** several passers-by need a new way at the same time
- **THEN** they look for it one after the other, in different frames

#### Scenario: A way is hard to find
- **WHEN** the search for a way has to look at thousands of places
- **THEN** it goes on in the next frames and finds the same way as if it had been done at once
- **AND** the passer-by waits for it

#### Scenario: Something else comes up
- **WHEN** a passer-by is sent elsewhere while a way is looked for
- **THEN** they follow the new way, and the other one is dropped
