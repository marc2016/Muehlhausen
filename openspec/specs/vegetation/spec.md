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

### Requirement: Plants follow the season

Flowers SHALL bloom only in their season, and in winter only dry stalks, bare shrubs and berries SHALL remain. Shrubs SHALL keep their place in every season.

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
