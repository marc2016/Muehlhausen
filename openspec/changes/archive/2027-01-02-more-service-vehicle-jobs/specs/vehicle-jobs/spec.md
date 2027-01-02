## ADDED Requirements

### Requirement: Jobs of the tow truck

The driver of a tow truck SHALL be offered to bring a broken car to a workshop, to bring a badly parked car to a car park, and to pull a car out of the mud back to a street. The car SHALL be loaded and put down with the truck's own winch. Nobody else SHALL take the car while the job runs.

#### Scenario: Breakdown

- **WHEN** the player has loaded the broken car and puts it down in front of the workshop
- **THEN** the job is done and paid

#### Scenario: Stuck in the mud

- **WHEN** the player has pulled the car out and puts it down on a street
- **THEN** the job is done, and its owner drives away

#### Scenario: Give up

- **WHEN** the player cancels the job before the car is loaded
- **THEN** the car does not stay behind as a part of a job

### Requirement: Jobs of the bus

The driver of a bus SHALL be offered to serve four stops of a line, to bring a class from its school to a place for a trip, and to return a teddy that was left in the bus. Trips of a class SHALL only be offered during the day.

#### Scenario: Serve a line

- **WHEN** the player stops at the sign and the passengers have got on
- **THEN** the game leads to the next stop, and the job is paid after the fourth

#### Scenario: Trip of a class

- **WHEN** the bus stands at the stop of the school
- **THEN** the children and their teacher get on one after the other, and get off again at the goal

#### Scenario: Teddy

- **WHEN** the player gets out at the door with the bus nearby and presses the button
- **THEN** the child has its teddy back

### Requirement: Jobs of the winter service

While snow lies, the driver of a plough SHALL be offered to clear a street, to put salt on smooth places and to push away a drift. Streets SHALL only be offered for clearing while there is snow on them. Without snow no job SHALL be offered.

#### Scenario: Clear a street

- **WHEN** the blade has pushed away nearly all of the snow on the lane
- **THEN** the job is done

#### Scenario: Too fast for salt

- **WHEN** the player drives quickly over a smooth place
- **THEN** it stays smooth, and the game asks to go slower

#### Scenario: Drift

- **WHEN** the player has pushed the drift three times with a run-up
- **THEN** the way is free, and the car behind it drives out

#### Scenario: Summer

- **WHEN** no snow lies
- **THEN** whoever drives a plough is offered no job
