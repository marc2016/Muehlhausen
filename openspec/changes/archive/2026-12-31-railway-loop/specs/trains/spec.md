## ADDED Requirements

### Requirement: A train runs round the village

A regional train SHALL always be on its way on the loop around the village, SHALL stop at both stations and SHALL be back at the same place after one period of the timetable. On the part that the loop shares with the main line it SHALL keep far away from the other trains.

#### Scenario: Wait at the station in the north

- **WHEN** a player waits on the platform of the station Mühlhausen Nord for four minutes
- **THEN** the train has come from the west, stood beside the platform and gone on to the east

#### Scenario: Shared track

- **WHEN** the train of the loop runs on the main line
- **THEN** no other train on the same track is within 200 metres

### Requirement: Gates close the crossings of the loop

Where the loop crosses an asphalt street there SHALL be gates, which close before the train comes and open once it has passed.

#### Scenario: Drive on the Heerener Straße

- **WHEN** the train is about to cross the street
- **THEN** both gates are down before it is there
