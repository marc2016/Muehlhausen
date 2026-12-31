# sound

## RENAMED Requirements

- FROM: `### Requirement: Background music follows the season`
- TO: `### Requirement: Background music follows the season and the time of day`

## MODIFIED Requirements

### Requirement: Background music follows the season and the time of day

The game SHALL play quiet background music that is different in each season and, within a season, in the morning (from 5), during the day (from 10), in the evening (from 17) and at night (from 22), with pauses between the pieces. The clock of the village SHALL decide, also while the player is inside a house. When the season or the time of day changes, the piece SHALL fade away and the matching one SHALL follow.

#### Scenario: Winter night

- **WHEN** the date is in winter and the clock of the village shows 23:00
- **THEN** the piece for winter nights is played

#### Scenario: The evening begins

- **WHEN** the clock reaches 17:00 while the piece for the day plays
- **THEN** that piece fades away and the piece for the evening begins
