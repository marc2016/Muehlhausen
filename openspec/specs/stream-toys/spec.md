# stream-toys Specification

## Purpose

Defines the toy ducks and paper boats that players let float down the streams.

## Requirements

### Requirement: Toys drift with the water

A toy duck or paper boat that is put into a stream SHALL drift down that stream, also into the next one, SHALL turn on its way and keep away from stones, and SHALL pass below bridges. All players SHALL see it in the same place.

#### Scenario: Follow a boat

- **WHEN** a player puts a paper boat into the Mühlbach and walks beside it
- **THEN** it floats with the water, goes below the bridges and comes out again

#### Scenario: Come later

- **WHEN** another player joins while the boat floats
- **THEN** they see it where the first player sees it

#### Scenario: Still water

- **WHEN** a player tries it at a pond or away from water
- **THEN** the game says that this needs a stream

### Requirement: Toys stay between the banks

The whole picture of a toy SHALL stay on the water wherever the stream is wide enough for it, and otherwise keep to its middle.

#### Scenario: A bend

- **WHEN** a paper boat drifts through a narrow bend
- **THEN** no part of it reaches over the bank

### Requirement: What swims passes below bridges

Toys and ducks SHALL glide below a bridge piece by piece, in its shadow, and come out on the other side in the same way.

#### Scenario: Stand on a footbridge

- **WHEN** a duck or a paper boat swims towards the bridge
- **THEN** its front goes out of sight at the edge of the bridge first, and appears first on the other side

### Requirement: Race on the Mühlbach

Toys that are put in just above the start SHALL wait there until 20 seconds after the first one and then go together. When a player's toy reaches the finish, the game SHALL tell its place and time. The race SHALL be among the places on the map.

#### Scenario: Race against a friend

- **WHEN** two players put their toys in at the start within 20 seconds
- **THEN** both toys start together, and each player hears their place at the finish

#### Scenario: Too late

- **WHEN** a toy is put in after the others have gone
- **THEN** it waits for a race of its own

### Requirement: Candles in the dark

When it is dark, each paper boat SHALL carry a burning candle that lights the water around it.

#### Scenario: Night falls

- **WHEN** paper boats float at night
- **THEN** each has a flame and a warm light, and ducks have none
