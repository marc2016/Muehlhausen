# calling-services Specification

## Purpose

Defines which services players can call with their phone, and what reporting a problem pays.

## Requirements

### Requirement: Players report blocked gullies

Under "Dienste" in the app "Rufen" players SHALL be able to report the nearest blocked gully if it is within 60 metres; otherwise the app SHALL lead there. Calling SHALL cost nothing. There SHALL be one report at a time, and it can be called off until the sweeper is in view.

#### Scenario: Report a gully
- **WHEN** a player beside a blocked gully taps "Melden"
- **THEN** the app says that the sweeper is coming and how far it still has to go

#### Scenario: Too far away
- **WHEN** the nearest blocked gully is further away
- **THEN** the app says how far it is, and "Hin" leads there

#### Scenario: No sweeper is free
- **WHEN** somebody else uses the sweeper
- **THEN** the app says so and offers no button to report

### Requirement: The sweeper comes and frees the gully

A villager SHALL drive the sweeper along the streets from out of view to the gully, free it and drive on, also out of a dead end. If the player stands in its way, the game SHALL ask them to make room.

#### Scenario: Watch it work
- **WHEN** the sweeper has stopped at the gully
- **THEN** the water runs off within seconds, and the sweeper drives away

### Requirement: Reports pay

Whoever has reported a gully SHALL get 2 Taler once it is free, once for each gully, also if a sweeper on its round was faster. Whoever frees it themselves SHALL only get what that pays.

#### Scenario: The gully is free
- **WHEN** the called sweeper has freed the gully
- **THEN** the game thanks the player and the 2 Taler are in the purse

#### Scenario: Called off
- **WHEN** the player calls the sweeper off
- **THEN** nothing is paid, and the gully can be reported again
