## ADDED Requirements

### Requirement: Jobs on the fields

Whoever drives a tractor or a harvester SHALL be offered jobs that suit it: ploughing, sowing, mowing and fetching bales with a tractor, reaping with a harvester. Without the right machine the player SHALL first be led to one. The job SHALL tell how much is done.

#### Scenario: Plough a field

- **WHEN** a player takes on the job to plough without a plough
- **THEN** they are led to a plough, then to a field, and the job is done once enough is ploughed

#### Scenario: Nothing to reap

- **WHEN** no ripe crop stands within reach
- **THEN** no job to reap is offered

## MODIFIED Requirements

### Requirement: Jobs are taken on by button

While a player drives a vehicle that has jobs, the game SHALL offer the next one with a small button that names it. No job SHALL begin without the button.

#### Scenario: Get into a fire engine

- **WHEN** the player gets into a fire engine
- **THEN** a button offers a job, and the player can drive around without taking it on

#### Scenario: Take on a job

- **WHEN** the player presses the button
- **THEN** the game says what to do and leads the player to the place

#### Scenario: Get into a tractor

- **WHEN** the player gets into a tractor
- **THEN** a button offers a job on the fields
