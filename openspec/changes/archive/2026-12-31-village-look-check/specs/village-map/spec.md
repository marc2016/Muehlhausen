## ADDED Requirements

### Requirement: Rows of garages have one row of roofs

Garages that stand one directly behind the other SHALL show their roofs side by side without walls between them; only the garage at the front SHALL show its wall and gate.

#### Scenario: Look at a garage yard

- **WHEN** a player looks at a row of garages that runs from north to south
- **THEN** the row shows one roof after the other and a single wall with a gate at its southern end

### Requirement: Beds stay beds in winter

A vegetable bed SHALL be recognisable as a bed in every season.

#### Scenario: Snow in the garden

- **WHEN** it is winter
- **THEN** a vegetable bed shows rows under snow with earth between them

### Requirement: Low things do not show above roofs

A thing of a garden that is lower than a house SHALL NOT stand so close behind a building that only its top shows above the roof.

#### Scenario: Look at a house from the front

- **WHEN** a player looks at a house
- **THEN** no table, clothes line, shed or bed seems to stand on its roof

### Requirement: Parked cars stand on paved ground

A car that the map parks at a garage SHALL stand on its drive, not on a lawn.

#### Scenario: Garage with its gate on the far side

- **WHEN** no drive leads behind such a garage
- **THEN** no car is parked behind it
