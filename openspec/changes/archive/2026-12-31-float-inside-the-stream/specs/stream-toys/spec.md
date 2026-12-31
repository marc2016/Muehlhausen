## MODIFIED Requirements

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

## ADDED Requirements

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
