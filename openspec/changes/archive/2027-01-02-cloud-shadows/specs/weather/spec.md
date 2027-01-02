# weather

## ADDED Requirements

### Requirement: Clouds throw shadows in summer

In summer the shadows of clouds SHALL drift over the village with the wind, over the ground as well as over houses, people and vehicles. While the sun shines there SHALL be a few large ones with soft edges, and with clouds many with patches of sun between them. They SHALL be at the same place for all players and stay there on the map when a player walks on. There SHALL be none at night, in rain and in other seasons.

#### Scenario: A sunny day in summer

- **WHEN** a player stands on a meadow on a sunny summer day
- **THEN** now and then a large soft shadow drifts over it to the east

#### Scenario: Clouds come up

- **WHEN** the weather changes from sun to clouds
- **THEN** the few shadows fade into many, and between them are patches of sun

#### Scenario: Rain and night

- **WHEN** it rains, or the sun has set
- **THEN** there are no shadows of clouds
