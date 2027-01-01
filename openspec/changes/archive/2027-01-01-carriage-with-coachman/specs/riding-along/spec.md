## ADDED Requirements

### Requirement: Ride along in a carriage

Beside a carriage that nobody drives, a player on foot SHALL be offered "Fahren" and "Mitfahren". With "Mitfahren" a coachman with a top hat SHALL drive, to a goal on the map or around, as a taxi does. The coachman SHALL take streets in the villages and tracks through the fields, SHALL only cross the B1 and SHALL stay out of the town. Where the player drives the carriage, none of this SHALL limit them.

#### Scenario: Along a track

- **WHEN** the player chooses a goal beside a track in the fields
- **THEN** the carriage takes them there along the track and stays there

#### Scenario: Not in the town

- **WHEN** the player chooses a goal that only streets of the town lead to
- **THEN** the coachman says that the carriage does not go there, or stops at the nearest street outside

#### Scenario: From a meadow

- **WHEN** the carriage stands in a yard or on a meadow with a street nearby
- **THEN** the coachman first drives around what stands there to that street
