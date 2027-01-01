## ADDED Requirements

### Requirement: One button puts things away

On foot and outside, the key G, a button on the screen and L1 on the controller SHALL put away whatever is in hand. What was in use SHALL end, and a torch that is put away SHALL go out. With empty hands there SHALL be no such button. When three things can be done at a place, L1 SHALL do the third of them instead.

#### Scenario: Free hands at once

- **WHEN** the player holds the football and presses G or L1
- **THEN** the hands are empty, the bag stays closed, and the football is in the bag

#### Scenario: Put the torch away

- **WHEN** the player puts away the torch while it shines
- **THEN** the light goes out
