# school Specification

## Purpose

The Osterfeldschule: its buildings and yard, its rooms, its people, and a school day that follows the real times.

## Requirements

### Requirement: The Osterfeldschule stands in the village
The school at Zum Osterfeld SHALL look like one school, with the plan and the roofs of the aerial image, a yard, an inner court and a playground. Building it SHALL NOT remove any building or change its number. It SHALL be a place to be led to.

#### Scenario: Look at the school
- **WHEN** the player stands at the bus stop Osterfeldschule
- **THEN** they see the yard, and the entrance with the name of the school

#### Scenario: Be led to the school
- **WHEN** the player looks for a place on the map
- **THEN** the school is one of them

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

### Requirement: Lessons are taught
In a lesson each class SHALL sit in its room with its teacher, or have sport in the gym. The teacher SHALL ask questions that suit the subject and the year, pupils SHALL put up their hands, one of them SHALL answer, and the board SHALL show it. Sums SHALL be right.

#### Scenario: Watch a lesson
- **WHEN** the player stands in a classroom during a lesson in maths
- **THEN** a sum is on the board, a pupil says the result, and then the board shows it

#### Scenario: Take part
- **WHEN** the player sits down at a free seat and puts up a hand while the teacher asks
- **THEN** the player gives the answer

### Requirement: Breaks are seen outside
In the breaks the pupils SHALL play in the yard and on the playground while two teachers watch. In the rain they SHALL stay in their classrooms. Before eight they SHALL come along the street, and after their last lesson those who do not stay SHALL go home.

#### Scenario: Break in the sun
- **WHEN** the player walks past the school at 9:45 on a dry school day
- **THEN** pupils run, hop and talk in the yard

#### Scenario: Break in the rain
- **WHEN** it rains during a break
- **THEN** the yard is empty, and the pupils are in their rooms

### Requirement: Everybody in the school is invented
Pupils, teachers and rooms SHALL be invented, and the logo of the real school SHALL NOT be used.

#### Scenario: Look for names
- **WHEN** the player walks through the school
- **THEN** no name of a real person is to be read
