## ADDED Requirements

### Requirement: The school is dark and locked when nobody is there
Outside its opening times the windows of the school SHALL be dark and its door SHALL be locked. The game SHALL say when the school is open. Whoever is inside when it closes SHALL be taken outside.

#### Scenario: In the evening
- **WHEN** the player walks against the door at 19:30
- **THEN** they stay outside, the windows are dark, and the game says when the school is open

#### Scenario: Before school in winter
- **WHEN** it is 7:50 on a school day in January
- **THEN** the windows are lit, and the player can go in

#### Scenario: The school closes
- **WHEN** the player is in the school at 16:00
- **THEN** they stand before its door

## MODIFIED Requirements

### Requirement: The school follows its real times
Lessons SHALL begin at 8:00, 8:45, 10:00, 10:45, 11:45 and 12:30 and take 45 minutes. At 9:30 the pupils SHALL have breakfast in class and then go outside until 10:00, and from 11:30 to 11:45 there SHALL be a second break. The doors SHALL open at 7:45, and the care SHALL end at 16:00. At weekends, on public holidays and in the school holidays of North Rhine-Westphalia nobody SHALL be there. All times are those of the clock of the village.

#### Scenario: The bell rings
- **WHEN** the player is in the school at 11:30 on a school day
- **THEN** a gong sounds, the game says until when the break lasts, and the pupils walk outside

#### Scenario: New Year's Day
- **WHEN** the player walks against the door of the school on 1 January
- **THEN** it is locked, and the game says that there are school holidays

#### Scenario: Afternoon
- **WHEN** the lessons of a class are over
- **THEN** some of its pupils go to the care and the others go home
