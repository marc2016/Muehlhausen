# forklifts Specification

## Purpose

Defines how forklifts and pallet jacks are used and how goods are moved and stacked with them.

## Requirements

### Requirement: Forklifts can be driven
Forklifts for pallets, heavy forklifts for containers and pallet jacks SHALL stand in the industrial estate. A player SHALL be able to drive the forklifts and to push a pallet jack on foot.

#### Scenario: Get on a forklift
- **WHEN** a player stands beside a forklift and chooses "Aufsteigen"
- **THEN** the player sits on it, drives it, and other players see both

### Requirement: Goods can be lifted and set down
A player SHALL be able to lift pallets with a forklift or a pallet jack, and containers with a heavy forklift from their long side. The load SHALL be seen on the fork and SHALL make the vehicle slower. It SHALL be set down where there is room, but not on streets, tracks or water.

#### Scenario: Move a pallet
- **WHEN** a player lifts a pallet, drives on and chooses "Abstellen"
- **THEN** the pallet stands there and blocks the way, and its old place is free

#### Scenario: Set down on a street
- **WHEN** a player wants to set a pallet down on a street
- **THEN** it stays on the fork and the player is told why

### Requirement: Goods can be stacked
Forklifts SHALL stack goods up to three high, pallets on pallets and containers on containers. The fork SHALL go to the height that is needed by itself. Only the topmost piece SHALL be lifted.

#### Scenario: Stack a pallet
- **WHEN** a player stops with a pallet in front of another one and chooses "Stapeln"
- **THEN** it stands on top of the other

#### Scenario: The stack is full
- **WHEN** three pallets stand on each other
- **THEN** no further one can be stacked there

### Requirement: Goods return to their places
Everything that was moved SHALL be back at its first place after 24 hours. Nobody SHALL get stuck in goods that appear where they stand.

#### Scenario: The next day
- **WHEN** 24 hours have passed since a pallet was moved
- **THEN** it stands at its first place again

### Requirement: The telescopic loader lifts bales and pallets

A player SHALL be able to lift round bales and pallets with the telescopic loader, also bales that a baler has left on a field, and to carry, set down and stack them up to three high. Bales SHALL be stacked on bales only and pallets on pallets only. Its arm SHALL go to the height that is needed by itself and extend on the way.

#### Scenario: Stack bales

- **WHEN** a player stops with a bale in front of another one and chooses "Stapeln"
- **THEN** it lies on top of the other, and all players see both

#### Scenario: Raise the arm

- **WHEN** the player chooses "Arm heben"
- **THEN** the arm goes up to its full height until the player chooses "Arm senken" or gets out

### Requirement: Trailers are loaded with a fork

The telescopic loader SHALL put up to three bales of straw or hay onto a trailer for bales, and up to three pallets or bales onto the large open trailer, and take them off again. Forklifts for pallets SHALL load pallets onto the large open trailer. Goods SHALL NOT go onto a trailer that somebody pulls, that is full, or that holds things from a bag.

#### Scenario: Load a bale

- **WHEN** a player stops with a bale of straw at a trailer for bales and chooses "Aufladen"
- **THEN** the bale lies on the trailer and can be brought to a farm

#### Scenario: The trailer is full

- **WHEN** three bales are on the trailer and the player wants to set down another one
- **THEN** it stays on the fork and the player is told why
