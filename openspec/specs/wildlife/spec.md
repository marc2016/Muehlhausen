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
Ducks SHALL swim on streams and ponds, also below narrow bridges, and no part of them SHALL reach over the bank.

#### Scenario: Come close to a duck
- **WHEN** a player comes close to a duck
- **THEN** it swims away and stays on the water

### Requirement: Birds suit the place and the season
The kinds of birds SHALL depend on the land, the houses, the water and the season. Birds that move south SHALL be missing in the cold seasons.

#### Scenario: Look for storks
- **WHEN** a player comes to the stork nest
- **THEN** a stork stands on it in spring and summer, and it is empty in autumn and winter

#### Scenario: Walk over a field in winter
- **WHEN** a player walks over a field in winter
- **THEN** crows, ravens and geese are there, but no starlings

### Requirement: Day and night animals take turns
Birds, hens and swallows SHALL be out by day; owls, bats and hedgehogs SHALL be out at night, bats and hedgehogs not in winter. Fireflies SHALL glow in summer nights only, and other insects SHALL fly by day only.

#### Scenario: Night falls
- **WHEN** it gets dark in summer
- **THEN** the birds fly off and fireflies glow

### Requirement: Hens live at the barns
Hens SHALL scratch in front of the barns by day and run aside when the player comes.

#### Scenario: Visit a farm
- **WHEN** a player comes to a barn by day
- **THEN** hens are there and a rooster may crow

### Requirement: The village is not crowded with animals
Only a share of the homes of animals SHALL be lived in, set by one number. Herds, deer, the animals of the dairy farm and the stork on its nest SHALL always be there.

#### Scenario: Come back to a place
- **WHEN** a player comes back to a place where no birds live
- **THEN** no birds live there this time either

### Requirement: Fish below the surface

Fish SHALL swim faintly visible in the ponds and streams in every season and SHALL NOT leave the water. Now and then one SHALL come up to the surface, where it is seen more clearly.

#### Scenario: Stand at a pond

- **WHEN** a player stands at a pond for a while
- **THEN** faint fish swim below the surface, and one comes up and leaves rings

#### Scenario: Pond and stream

- **WHEN** a player looks into a pond and into a stream
- **THEN** carp, tench, rudd, perch and pike are only in the pond, and trout and minnows only in the stream
