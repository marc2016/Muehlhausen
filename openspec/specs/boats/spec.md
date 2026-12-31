# boats Specification

## Purpose

Defines the boats on the lake, how they come into the water and where they are in winter.

## Requirements

### Requirement: Player drives boats
The game SHALL have pedal boats, a swan pedal boat, a motorboat, a rowing boat, a sailing boat and a rubber dinghy at the lake. The player SHALL be able to get into each of them from the shore or the jetty and to steer it like a vehicle. The motorboat SHALL be the fastest. A moving boat SHALL leave a wake.

#### Scenario: Go out on the lake
- **WHEN** the player stands on the jetty beside a boat and gets in
- **THEN** they can go anywhere on the lake with it

### Requirement: Boats stay on the water
A boat SHALL move over open water only and SHALL NOT pass through the shore, the jetty or another boat.

#### Scenario: Reach the shore
- **WHEN** the player steers a boat against the shore
- **THEN** it stops there or slides along

### Requirement: Player gets out at the shore
The player SHALL be able to get out of a boat where there is land or a jetty beside it. Elsewhere the game SHALL say where that is possible. After loading a game that ended in a boat, the player SHALL be where they got in.

#### Scenario: Get out in the middle of the lake
- **WHEN** the player wants to get out far from the shore
- **THEN** they stay in the boat and read that they have to go to the shore or the jetty

### Requirement: Sailing depends on the weather
The sailing boat SHALL be faster in rain and fastest in a storm.

#### Scenario: Storm
- **WHEN** a storm comes up
- **THEN** the sailing boat is faster than in calm weather

### Requirement: Boats are launched from trailers
The player SHALL be able to launch a boat from a trailer whose rear is close to open water with enough room, and to pull a boat up that floats behind a trailer with room for it. Both SHALL be possible from the car that pulls the trailer and on foot beside it, and pulling up also from the boat.

#### Scenario: Launch a boat
- **WHEN** the player backs a trailer with a boat down to the water and presses F or the button "Abladen"
- **THEN** the boat slides off the trailer and floats behind it

#### Scenario: No water
- **WHEN** there is no open water behind the trailer
- **THEN** launching is not offered

#### Scenario: Pull a boat up
- **WHEN** the player steers a boat behind an empty trailer at the shore and presses F or the button "Aufladen"
- **THEN** the boat is pulled onto the trailer and the player stands beside it

### Requirement: Boats rest in winter
In winter the lake is frozen, and nobody SHALL be able to use a boat. Boats that are not on a trailer SHALL stand on land beside the lake under a cover, and boats on trailers SHALL be covered too.

#### Scenario: Winter begins
- **WHEN** the season changes to winter
- **THEN** the boats stand covered on land, and a player who was in a boat stands at the shore or on the ice
