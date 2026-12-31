# sound Specification

## Purpose

Defines what can be heard in the game and how the player turns it off.

## Requirements

### Requirement: The village can be heard

The game SHALL play sounds for steps, doors, vehicles, animals near the player, the stream, finds, errands and fireworks. Steps SHALL depend on the ground, and the stream SHALL become louder the closer the player is.

#### Scenario: Walk from the street onto grass

- **WHEN** the player walks from a street onto a meadow
- **THEN** the steps sound softer

#### Scenario: Walk to the stream

- **WHEN** the player comes closer to a stream
- **THEN** its murmur becomes louder

#### Scenario: Go into a house

- **WHEN** the player goes through a front door
- **THEN** the door is heard and the sounds of the outside stop

### Requirement: Vehicles sound like what they are

An engine SHALL be heard starting when the player gets into a vehicle with an engine that nobody drives, SHALL run while the player sits in it, and SHALL be heard stopping when the player gets out. It SHALL follow the speed, SHALL fall back with each gear if it has gears, and SHALL sound stronger while the vehicle speeds up. Bicycles and skateboards SHALL have no engine sound.

#### Scenario: Speed up

- **WHEN** the player speeds up in a car
- **THEN** the pitch of the engine rises in each gear and falls back when the gear changes

#### Scenario: Ride along

- **WHEN** the player gets into the vehicle of another player
- **THEN** its engine is heard running without being started

### Requirement: Tyres and brakes can be heard

Tyres SHALL squeal in fast bends and when the player brakes hard on a street. The wheels SHALL sound different on gravel, grass, snow and wet streets. Buses and trucks SHALL let air off when they stop, and large vehicles SHALL beep while they go backwards.

#### Scenario: Fast bend

- **WHEN** the player drives a car through a tight bend at high speed on a street
- **THEN** the tyres squeal

#### Scenario: Back up with a bus

- **WHEN** the player drives a bus backwards
- **THEN** a warning beeps until it stops

### Requirement: Vehicles of others can be heard

Vehicles with an engine that villagers, the post, the services or other players drive SHALL be heard near the player, louder the closer they are and from the side on which they are. At most four of them SHALL be heard at once. The horns of villagers SHALL be heard.

#### Scenario: A car drives by

- **WHEN** a car drives past the player from left to right
- **THEN** its engine becomes louder and then softer, and moves from the left to the right

#### Scenario: Go inside

- **WHEN** the player goes into a house
- **THEN** no vehicle is heard any more

### Requirement: Player can use the horn

The player SHALL be able to sound the horn of a car, tractor or combine harvester and the bell of a bicycle, by key and by button.

#### Scenario: Horn

- **WHEN** the player presses H in a car
- **THEN** the horn sounds

### Requirement: Background music follows the season and the time of day

The game SHALL play quiet background music that is different in each season and, within a season, in the morning (from 5), during the day (from 10), in the evening (from 17) and at night (from 22), with pauses between the pieces. The clock of the village SHALL decide, also while the player is inside a house. When the season or the time of day changes, the piece SHALL fade away and the matching one SHALL follow.

#### Scenario: Winter night

- **WHEN** the date is in winter and the clock of the village shows 23:00
- **THEN** the piece for winter nights is played

#### Scenario: The evening begins

- **WHEN** the clock reaches 17:00 while the piece for the day plays
- **THEN** that piece fades away and the piece for the evening begins

### Requirement: The title screen has quiet music

The title screen SHALL play the music of the season and the time of day, more quietly than on the map. When the game starts, the piece SHALL go on and become as loud as the music on the map. A button on the title and the key M SHALL turn the music on and off without starting the game, and the game SHALL remember the choice.

#### Scenario: Turn on the music on the title

- **WHEN** the browser has refused sound so far and the player taps the music button on the title
- **THEN** quiet music begins and the title stays

#### Scenario: Turn off the music on the title

- **WHEN** music plays on the title and the player taps the music button
- **THEN** the music stops and stays off on the map

### Requirement: Player can turn the sound off

The app on the phone and the key M SHALL switch between all sound, effects without music, and silence. The game SHALL remember the choice in the browser.

#### Scenario: Come back

- **WHEN** the player has chosen silence and opens the game again
- **THEN** the game is silent

### Requirement: Sound respects the browser

Sound SHALL start as soon as the browser allows it, at the latest with the first tap or key after which it does, and SHALL stop while the page is hidden. The game SHALL work without sound where the browser offers none.

#### Scenario: Change to another tab

- **WHEN** the player changes to another tab
- **THEN** the game is silent until the player comes back

#### Scenario: The browser wants a tap first

- **WHEN** the browser refuses sound when the game opens
- **THEN** the sound starts with the first tap or key

### Requirement: Birds and hens have voices
Ravens, crows, magpies, pigeons, storks, owls and hens SHALL be heard when they are near.

#### Scenario: Come close to a rooster
- **WHEN** a rooster near the player crows
- **THEN** its voice is heard
