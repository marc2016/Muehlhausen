# vegetation Specification

## Purpose

Defines which plants grow in and around the village, where and when.

## Requirements

### Requirement: Plants suit their place
Grasses, flowers and shrubs SHALL grow according to their surroundings: mown lawns at houses, meadow plants on meadows, field flowers at the edges of fields, water plants at banks and ferns and brambles in woods. They SHALL NOT grow on streets, ways, water, sports grounds or railway lines, and SHALL NOT block the way.

#### Scenario: Walk from a wood to a field
- **WHEN** a player walks in summer from a wood to the edge of a field
- **THEN** there are ferns in the wood, and poppies and cornflowers at the field

#### Scenario: Two players at the same place
- **WHEN** two players stand at the same place on the same day
- **THEN** both see the same plants

### Requirement: Gardens have beds
Gardens at houses SHALL have beds of earth along many of their fences and hedges, at walls of the houses and in the lawn. Garden flowers and shrubs that suit the season SHALL grow in them. Beds SHALL leave doors, paths, terraces and things in the garden free, and only low plants SHALL grow below windows.

#### Scenario: Walk past the gardens in summer
- **WHEN** a player walks past the houses in July
- **THEN** lavender, phlox and marguerites bloom in beds at fences and walls

#### Scenario: Visit the same garden in winter
- **WHEN** a player comes to the same garden in January
- **THEN** only a few Christmas roses and snowdrops bloom, the shrubs stand in the same places, and evergreen ones carry snow

### Requirement: Plants follow the season
Flowers SHALL bloom only in their season. In winter only Christmas roses in gardens and snowdrops in gardens and woods SHALL bloom, and elsewhere only dry stalks, bare shrubs and berries SHALL remain. Shrubs SHALL keep their place in every season.

#### Scenario: Visit a meadow in January
- **WHEN** a player stands on a meadow in January
- **THEN** no flower blooms, and dry grass stands in the snow

### Requirement: Plants move
Grasses and flowers near the player SHALL sway in the wind and give way when the player walks through them.

#### Scenario: Walk through tall grass
- **WHEN** a player walks through tall grass
- **THEN** the grass beside the player bends aside

#### Scenario: Mow a meadow
- **WHEN** a machine mows or ploughs a place
- **THEN** no grass or flower stands there any more

### Requirement: Shrubs look leafy
Bushes and shrubs with leaves SHALL consist of overlapping tufts of leaves with light and shade, without a visible grid.

#### Scenario: Stand in front of a bush
- **WHEN** a player stands in front of a bush in summer
- **THEN** its edge consists of leaves, and its top is lighter than its foot
