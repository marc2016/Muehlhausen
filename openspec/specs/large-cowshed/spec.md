# large-cowshed Specification

## Purpose

Defines the large cowshed in the north of the village, which players walk through from one side to the other.

## Requirements

### Requirement: The large cowshed can be walked through

The cowshed in the north of the village SHALL have a gate in the west and one in the east, both visible from the front. A player on foot SHALL be able to enter by either gate and leave by either gate, and SHALL then stand outside that gate.

#### Scenario: From the west to the east

- **WHEN** the player walks into the western gate and along the alley to its other end
- **THEN** the player stands on the map in front of the eastern gate

#### Scenario: Back out

- **WHEN** the player turns round inside and walks out by the gate through which they came
- **THEN** the player stands in front of that gate again

### Requirement: Cows and calves live in it

Cows SHALL stand on both sides of the alley, others SHALL lie in straw, and calves SHALL have a pen. The player SHALL stay in the alley and SHALL be able to pet every cow that stands at it.

#### Scenario: Pet a cow

- **WHEN** the player stands in front of a cow at the alley and chooses "Streicheln"
- **THEN** the cow moos and a heart appears above it
