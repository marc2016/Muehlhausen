## ADDED Requirements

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
