## ADDED Requirements

### Requirement: Bimbergtal belongs to the map

The map SHALL reach south to beyond the motorway A 44 and show the Bimbergtal with its streams, woods, meadows and paths as OpenStreetMap and the aerial images have them. Places in the village SHALL keep their coordinates.

#### Scenario: Walk into the valley

- **WHEN** the player walks south from the village across the Werler Straße
- **THEN** paths lead through the valley past the dam to Gut Bimberg

#### Scenario: Continue an older game

- **WHEN** the player opens a game that was saved before the map grew
- **THEN** the character stands where they left it

### Requirement: The motorway crosses the valley

The A 44 SHALL be closed to players and cross the valleys on viaducts below which players can pass. A deck SHALL turn transparent while the player is below it.

#### Scenario: Walk below the viaduct

- **WHEN** the player walks below the viaduct
- **THEN** the deck turns transparent and the character stays visible

#### Scenario: Try to enter the motorway

- **WHEN** the player walks or drives towards the motorway
- **THEN** they cannot enter it

### Requirement: Gut Bimberg looks like an estate with horses

Gut Bimberg SHALL have its buildings around a yard, and fenced paddocks of sand with horses.

#### Scenario: Visit the estate

- **WHEN** the player walks onto the yard
- **THEN** they see the stables, the barns and the paddocks around it
