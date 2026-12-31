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
