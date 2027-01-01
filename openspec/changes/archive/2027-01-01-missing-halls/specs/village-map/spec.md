## ADDED Requirements

### Requirement: Halls that the map data lack stand in the village

Large halls and barns that the aerial images show and OpenStreetMap lacks SHALL stand at their real place with the colour of their roof. They SHALL be added without moving or renumbering any other building. Buildings that are gone on the aerial images SHALL stay out.

#### Scenario: Look at the hall with solar panels

- **WHEN** a player walks to the meadow north of the Werler Straße
- **THEN** a hall with solar panels on its roof stands there

#### Scenario: Load an older game

- **WHEN** a player loads a game that was saved before the halls were built
- **THEN** every house has the look and the number that it had
