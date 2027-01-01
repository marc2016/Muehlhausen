## MODIFIED Requirements

### Requirement: Passers-by walk through the village

While the player is among the houses, invented people SHALL walk along the streets nearby, on the pavement where there is one and otherwise at the side of the street. They SHALL use the roadway only to cross it or to get past something that blocks the pavement, and SHALL NOT stop on it to greet.

#### Scenario: Stand at a village street

- **WHEN** the player stands at a street among houses for a while
- **THEN** people come past, and they walk at the side of the street

#### Scenario: Leave the village

- **WHEN** the player is in the fields, far from any house
- **THEN** no new passers-by appear there

#### Scenario: Walk along a street with a pavement

- **WHEN** a passer-by goes along a street with a pavement and passes a lamp
- **THEN** they walk around the lamp and stay off the middle of the roadway

#### Scenario: Cross a street

- **WHEN** a passer-by has to get to the other side
- **THEN** they cross without walking along the roadway, on a zebra crossing if one is near
