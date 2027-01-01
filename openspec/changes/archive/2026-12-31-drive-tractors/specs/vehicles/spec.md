## ADDED Requirements

### Requirement: Player drives tractors

The game SHALL have tractors that the player gets into like a car. They SHALL be slower than cars on streets and faster than cars on fields.

#### Scenario: Cross a field

- **WHEN** the player drives a tractor from a street onto a field
- **THEN** it keeps most of its speed

### Requirement: Tractors pull trailers

The player SHALL be able to hitch a trailer that stands behind the tractor and to unhitch it anywhere, by key and by button. A trailer SHALL follow the tractor on its drawbar and SHALL stop at obstacles like any vehicle.

#### Scenario: Drive a curve

- **WHEN** a tractor with a trailer turns
- **THEN** the trailer turns later and takes the shorter way through the curve

#### Scenario: Go backwards

- **WHEN** the player drives backwards with a trailer
- **THEN** the trailer goes in the chosen direction and does not fold up

#### Scenario: Leave a trailer

- **WHEN** the player unhitches the trailer and drives away
- **THEN** it stays there and can be hitched again
