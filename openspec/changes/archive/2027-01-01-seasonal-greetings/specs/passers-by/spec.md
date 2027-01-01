## MODIFIED Requirements

### Requirement: Passers-by greet

A passer-by SHALL stop, turn to the player and greet when the player comes close, and SHALL then walk on. The greeting SHALL fit the time of day, the season, the weather, a special day or what the passer-by is doing, by the clock of the village. It SHALL NOT contradict the time of day, the light or the weather. The postman, the parcel driver and those who clear the pavement SHALL greet in the same way.

#### Scenario: Meet someone

- **WHEN** the player comes close to a passer-by
- **THEN** a short German greeting appears above the passer-by, who walks on after a few seconds even if the player stays

#### Scenario: Meet someone in the evening

- **WHEN** the player meets passers-by in the evening
- **THEN** some of them say good evening, and none says good morning

#### Scenario: Meet people in another season

- **WHEN** the player meets passers-by in winter and, after an admin has changed the season, in summer
- **THEN** some talk about the cold in winter and about the sunny day in summer, and never the other way round

#### Scenario: Meet people on a special day

- **WHEN** the player meets passers-by at Christmas, New Year or Easter
- **THEN** some of them wish a merry Christmas, a happy New Year or a happy Easter
