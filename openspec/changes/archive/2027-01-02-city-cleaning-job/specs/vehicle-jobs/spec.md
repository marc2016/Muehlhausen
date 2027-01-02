## ADDED Requirements

### Requirement: Jobs of the city cleaning

The driver of a truck of the city cleaning SHALL be offered what makes the village or the town untidy, one kind after the other, each at the nearest place. The work SHALL be done on foot, and the job SHALL be paid on top of it. Nobody SHALL be able to spray graffiti.

#### Scenario: Empty a bin as a job

- **WHEN** a player takes on "Mülleimer leeren" and empties the bin
- **THEN** the job is done, and the player gets 6 Taler more than without the job

#### Scenario: Somebody else was faster

- **WHEN** another player has tidied the place first
- **THEN** the job ends without pay, and the next one can be taken on
