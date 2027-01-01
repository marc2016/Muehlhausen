## ADDED Requirements

### Requirement: Rain and light cost little

The work of drawing rain SHALL NOT grow with how hard it rains. The light at night SHALL be put together without sending a new picture to the graphics chip in every frame, and SHALL NOT be drawn again while nothing in it changes.

#### Scenario: A thunderstorm at night

- **WHEN** the player stands in the village in a thunderstorm at night
- **THEN** the rain looks as in lighter rain, only denser, longer and more slanted
- **AND** the game does no more work for it than in drizzle
