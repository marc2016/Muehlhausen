# station-life Specification

## Purpose

Defines what goes on at the station of Unna between the trains.

## Requirements

### Requirement: People travel by train from Unna
People SHALL come out of the station of Unna, walk through the tunnel to the platform, wait there and get into the train, and others SHALL get out of it. Most SHALL have luggage. Fewer SHALL travel at night. All players SHALL see the same people.

#### Scenario: Wait for the train
- **WHEN** a player stands on platform 1 by day until the train has left
- **THEN** people with suitcases have gathered there, and are gone with the train

### Requirement: The station tells about the next train
Boards on the platforms SHALL show where the next train goes and when it comes, and the clocks on platforms SHALL show the time of day. Before the train comes there SHALL be a gong and an announcement that can be read.

#### Scenario: Train is announced
- **WHEN** the train to Mühlhausen comes in half a minute
- **THEN** a gong sounds and the words of the announcement appear above the nearest board

### Requirement: Trains are heard when they stop
A train that stops at a station SHALL squeal before it stands.

#### Scenario: Train comes in
- **WHEN** a player is near a platform at which a train stops
- **THEN** they hear its brakes, and air when it stands

### Requirement: The tunnel has a kiosk
A kiosk in the tunnel of Unna SHALL sell food and drinks.

#### Scenario: Buy a coffee
- **WHEN** a player stands at the counter of the kiosk
- **THEN** they can buy a coffee with their Taler

### Requirement: Pigeons live on the roofs
Pigeons SHALL sit on the roofs of the platforms and fly up when a train passes.

#### Scenario: Train passes
- **WHEN** a train rolls past a roof with pigeons
- **THEN** they fly a round and sit down again
