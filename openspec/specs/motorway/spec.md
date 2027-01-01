# motorway Specification

## Purpose

Defines the traffic on the A 44, its rest areas and the travellers who stop there.

## Requirements

### Requirement: Traffic on the motorway
Many cars, lorries, semi-trailers and buses SHALL drive on the A 44 in both directions, each on the right-hand carriageway, and SHALL cross the viaducts on their decks. At night there SHALL be fewer, with their headlights on. All players SHALL see the same traffic at the same time.

#### Scenario: Look at the motorway by day
- **WHEN** a player stands beside the motorway by day
- **THEN** vehicles come by in both directions all the time

#### Scenario: At night
- **WHEN** a player stands there at eleven in the evening
- **THEN** fewer vehicles come by, and their headlights shine

### Requirement: Two rest areas
North and south of the motorway there SHALL be a rest area each, with parking places for lorries and cars, toilets, tables and lamps, and without a petrol station. Players SHALL reach both without entering the motorway.

#### Scenario: Visit a rest area
- **WHEN** the player follows the path through the wood to the motorway
- **THEN** they can walk onto the rest area, but not onto the motorway

#### Scenario: Take a car
- **WHEN** the player gets into one of the parked cars of a rest area
- **THEN** they can drive away with it

### Requirement: Travellers stop at the rest areas
Some vehicles SHALL leave the motorway for a rest area, park there for a while and go back onto the motorway. At the rest area they SHALL stop for the player and for what is in their way, and SHALL go back only where there is a gap.

#### Scenario: Watch a rest area
- **WHEN** a player stays at a rest area for five minutes
- **THEN** vehicles have come, parked and left again

#### Scenario: Stand in the way
- **WHEN** the player stands in front of a vehicle that drives through the rest area
- **THEN** it stops, and goes on when the way is free
