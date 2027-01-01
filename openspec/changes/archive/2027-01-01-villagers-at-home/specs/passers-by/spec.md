## ADDED Requirements

### Requirement: Villagers have a house

Everybody who leaves a house SHALL live there and SHALL come back to the same house. Nobody SHALL be outside and at home at the same time.

#### Scenario: Somebody is out

- **WHEN** the player meets somebody in the street and then enters that person's house
- **THEN** that person is not inside

#### Scenario: Somebody comes home

- **WHEN** a passer-by goes in at their door and the player follows
- **THEN** that person is inside

#### Scenario: Walk with the dog

- **WHEN** somebody walks a dog
- **THEN** it is the dog of their household, and it is not at home meanwhile
