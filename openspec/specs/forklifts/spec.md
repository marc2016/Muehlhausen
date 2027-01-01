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
