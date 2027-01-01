# poetry-path Specification

## Purpose

Boards with poems along the way beside the railway in Uelzen.

## Requirements

### Requirement: Poems beside the way

Along the way south of the railway in Uelzen boards SHALL stand, and players on foot SHALL be able to read the poem on each of them. Whoever has read all SHALL get Taler once.

#### Scenario: Reading

- **WHEN** a player stands at a board and presses "Gedicht lesen"
- **THEN** its title and its lines are shown, and how many boards there are

#### Scenario: The last one

- **WHEN** a player reads the last poem that they had not read yet
- **THEN** they get Taler, and reading again pays nothing
