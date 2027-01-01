## ADDED Requirements

### Requirement: The regional train stops at the station

The regional train SHALL stop beside the platform of its track in both directions, wait there for some seconds and go on. Freight trains SHALL pass through without stopping. All players SHALL see a train at the same place also while it stops.

#### Scenario: Wait on the platform

- **WHEN** a player waits on a platform for four minutes
- **THEN** a regional train has slowed down, stood beside the platform and left again

#### Scenario: Freight train

- **WHEN** a freight train reaches the station
- **THEN** it passes through at its even speed

### Requirement: Gates close the level crossing

The level crossing at the Mühlhausener Hellweg SHALL have a gate on each side, which closes before a train comes and opens once it has passed.

#### Scenario: A train comes

- **WHEN** a train is about to reach the level crossing
- **THEN** both gates are down before it is there

#### Scenario: A train waits at the station

- **WHEN** the regional train to the east has just stopped before the level crossing
- **THEN** the gates are open until it is about to go on
