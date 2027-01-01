## ADDED Requirements

### Requirement: Taler as a gift

Taler that an admin gave SHALL count like earned ones, each gift exactly once on all devices of the player. The game SHALL say so when they arrive: at once in the village, or else at the next visit.

#### Scenario: In the village

- **WHEN** an admin gives 50 Taler to a player who is in the village
- **THEN** the game of the player says so, and they have 50 Taler more

#### Scenario: Away

- **WHEN** the player comes back after a gift
- **THEN** they get it once, and not again at the visit after that
