# vehicle-jobs Specification

## Purpose

Defines the jobs that drivers of service vehicles can take on, and how they are offered, cancelled and done.

## Requirements

### Requirement: Jobs are taken on by button

While a player drives a vehicle that has jobs, the game SHALL offer the next one with a small button that names it. No job SHALL begin without the button.

#### Scenario: Get into a fire engine

- **WHEN** the player gets into a fire engine
- **THEN** a button offers a job, and the player can drive around without taking it on

#### Scenario: Take on a job

- **WHEN** the player presses the button
- **THEN** the game says what to do and leads the player to the place

#### Scenario: Get into a tractor

- **WHEN** the player gets into a tractor
- **THEN** a button offers a job on the fields

### Requirement: Jobs can be cancelled

The player SHALL be able to cancel a running job at any time, in the vehicle and on foot. A cancelled job SHALL not be paid.

#### Scenario: Cancel

- **WHEN** the player cancels a job
- **THEN** its navigation ends and what belonged to it disappears

### Requirement: Jobs of the fire brigade

The driver of a fire engine SHALL be offered to rescue a cat from a tree and to put out a small fire. Both SHALL need the fire engine nearby. No house SHALL burn. The flames SHALL fit what burns: out of a bin they come through its opening.

#### Scenario: Rescue the cat

- **WHEN** the player stands at the tree with the fire engine nearby and puts up the ladder
- **THEN** they can fetch the cat, which climbs down unharmed

#### Scenario: Put out the fire

- **WHEN** the player sprays water on the fire several times
- **THEN** the flames get smaller each time until the fire is out

#### Scenario: The engine is too far away

- **WHEN** the player is at the tree or the fire without a fire engine nearby
- **THEN** the game says that it has to come closer

#### Scenario: A bin burns

- **WHEN** the player sees a burning bin
- **THEN** the flames rise from its opening, no wider than the bin, and the bin itself stays visible

### Requirement: Jobs of the police

The driver of a police car SHALL be offered to bring home a dog that ran away, to ask for quiet where music is too loud, and to return a lost purse.

#### Scenario: Bring the dog home

- **WHEN** the player has put the dog on the lead
- **THEN** it follows them, rides along in the car, and the game leads to the door of its home

### Requirement: Jobs on the fields

Whoever drives a tractor or a harvester SHALL be offered jobs that suit it: ploughing, sowing, mowing and fetching bales with a tractor, reaping with a harvester. Without the right machine the player SHALL first be led to one. The job SHALL tell how much is done.

#### Scenario: Plough a field

- **WHEN** a player takes on the job to plough without a plough
- **THEN** they are led to a plough, then to a field, and the job is done once enough is ploughed

#### Scenario: Nothing to reap

- **WHEN** no ripe crop stands within reach
- **THEN** no job to reap is offered

### Requirement: Jobs of the craftspeople

The driver of a van SHALL be offered to mend a fence, a street lamp, a roof or a burst pipe, in turn. Each SHALL be mended on foot, stroke by stroke, with the van nearby, and SHALL be paid with 10 Taler. Players SHALL not be sent where the craftspeople of the village come soon.

#### Scenario: Mend a roof

- **WHEN** a player has taken on a job for a roof, gets out at the house and presses the button
- **THEN** a ladder is put up, the player stands on the roof and lays tiles with each further press, and is paid once the roof is closed

#### Scenario: Van too far away

- **WHEN** a player wants to begin and the van is too far away
- **THEN** the player is told to drive it closer, and nothing is mended

#### Scenario: Walk away

- **WHEN** a player on a ladder or a roof walks on
- **THEN** they are on the ground again, and what is mended stays so

### Requirement: What has happened in the village comes first

Something for the fire brigade, the police and the craftspeople SHALL happen in the village also when nobody drives their vehicles. Whoever gets into such a vehicle SHALL be offered this place first, unless somebody was called already.

#### Scenario: Drive to the fire oneself

- **WHEN** a bin burns in the village and the player gets into a fire engine
- **THEN** the button offers this fire as a job

### Requirement: Jobs of the ambulance

The driver of an ambulance or the emergency doctor's car SHALL be offered to help somebody beside a street who has sprained an ankle, feels dizzy or was stung. The patient SHALL be treated on foot step by step, with the vehicle nearby. Nobody SHALL be badly hurt.

#### Scenario: Treat a sprained ankle

- **WHEN** the player stands beside the patient with the ambulance nearby and presses the button for each step
- **THEN** the patient gets a bandage, stands up and thanks the player, who is paid

#### Scenario: The ambulance is too far away

- **WHEN** the player wants to begin without an ambulance or doctor's car nearby
- **THEN** the game says that it has to come closer

### Requirement: Take a patient to the hospital

Within reach of the hospital of Unna the driver of an ambulance SHALL also be offered to take somebody there. The patient SHALL ride along, and the game SHALL lead to the hospital.

#### Scenario: Bring somebody to the hospital

- **WHEN** the patient is in the ambulance and the player stops in front of the hospital, gets out and presses the button
- **THEN** the patient goes in, and the job is paid

#### Scenario: Far from the hospital

- **WHEN** a player drives an ambulance in Mühlhausen
- **THEN** only patients who are treated on the spot are offered

### Requirement: Jobs begin in the town of Unna

Whoever drives a vehicle of the police, the ambulance service or the fire brigade in the town SHALL be offered jobs there, close to where they are.

#### Scenario: Start at the police station

- **WHEN** a player gets into the police car at the police station of Unna
- **THEN** a job in the streets around is offered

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

### Requirement: Jobs of the city cleaning

The driver of a truck of the city cleaning SHALL be offered what makes the village or the town untidy, one kind after the other, each at the nearest place. The work SHALL be done on foot, and the job SHALL be paid on top of it. Nobody SHALL be able to spray graffiti.

#### Scenario: Empty a bin as a job

- **WHEN** a player takes on "Mülleimer leeren" and empties the bin
- **THEN** the job is done, and the player gets 6 Taler more than without the job

#### Scenario: Somebody else was faster

- **WHEN** another player has tidied the place first
- **THEN** the job ends without pay, and the next one can be taken on
