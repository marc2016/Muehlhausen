# wildlife Specification

## Purpose

Defines the insects and the shy wild animals of the village.

## Requirements

### Requirement: Insects fly in the warm seasons
Butterflies and bees SHALL visit flowers and dragonflies SHALL fly at the water in their seasons, and no insect SHALL fly in winter.

#### Scenario: Stand on a meadow in July
- **WHEN** a player stands on a flowering meadow in July
- **THEN** butterflies and bees fly from flower to flower

#### Scenario: Stand on a meadow in January
- **WHEN** a player stands on a meadow in January
- **THEN** no insect is there

### Requirement: Wild animals are shy
Birds, hares and squirrels SHALL live where they would in reality and flee from the player and from cars.

#### Scenario: Walk towards a flock
- **WHEN** a player or a car comes close to birds on the ground
- **THEN** they fly away

#### Scenario: Walk towards a squirrel
- **WHEN** a player comes close to a squirrel
- **THEN** it runs to its tree and climbs up

### Requirement: Ducks swim on the streams
Ducks SHALL swim on streams and ponds and SHALL NOT leave the water.

#### Scenario: Come close to a duck
- **WHEN** a player comes close to a duck
- **THEN** it swims away and stays on the water
