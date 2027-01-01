## ADDED Requirements

### Requirement: The map is fetched while the title is shown

The game SHALL begin to fetch the files of the map when the page opens, not only after the tap on the title. If they are not there when the map opens, or could not be fetched, the map SHALL fetch them itself and SHALL say so if that fails.

#### Scenario: A slow connection

- **WHEN** a player looks at the title for a few seconds and then taps on it
- **THEN** the map opens without fetching its files again
