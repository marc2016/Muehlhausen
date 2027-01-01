## ADDED Requirements

### Requirement: Tractors work with implements

The game SHALL have a plough, a disc harrow, a seed drill, a sprayer, a slurry tanker, a manure spreader, a mower, a rake, a round baler and a loader wagon, which are hitched like trailers.

#### Scenario: Hitch a plough

- **WHEN** the player backs up to the plough and hitches it
- **THEN** it follows the tractor and is ready for work

### Requirement: Machines are lowered or unfolded for work

The player SHALL be able to start and stop the work of a machine by key and by button. A wide machine SHALL be folded on the road and SHALL unfold only where there is room.

#### Scenario: Unfold beside a wall

- **WHEN** the player unfolds the mower and a wall is in the way
- **THEN** it stays folded

#### Scenario: Leave a machine

- **WHEN** the player unhitches an unfolded machine
- **THEN** it folds up

### Requirement: Player drives more farm machines

The game SHALL have a large tractor that pulls the same implements, a forage harvester, a beet harvester and a telescopic loader.

#### Scenario: Harvest beets

- **WHEN** the player drives the beet harvester over a beet field
- **THEN** the beets are gone behind it

## MODIFIED Requirements

### Requirement: Player drives combine harvesters

The game SHALL have combine harvesters on the corn fields that the player gets into like a car. They SHALL be the slowest vehicles with an engine, SHALL keep most of their speed on fields and SHALL reap the corn while their header is down.

#### Scenario: Drive over a field

- **WHEN** the player drives a combine harvester with its header down
- **THEN** its reel turns, stubble and a row of straw stay behind it, and the reel stands still again when the machine stops
