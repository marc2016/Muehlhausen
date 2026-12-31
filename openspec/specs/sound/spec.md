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

An engine SHALL run while the player sits in a car, tractor or combine harvester and SHALL follow the speed. Bicycles and skateboards SHALL have no engine sound.

#### Scenario: Speed up

- **WHEN** the player speeds up in a car
- **THEN** the pitch of the engine rises

### Requirement: Player can use the horn

The player SHALL be able to sound the horn of a car, tractor or combine harvester and the bell of a bicycle, by key and by button.

#### Scenario: Horn

- **WHEN** the player presses H in a car
- **THEN** the horn sounds

### Requirement: Background music follows the season

The game SHALL play quiet background music that is different in each season, with pauses between the pieces.

#### Scenario: Winter

- **WHEN** the date is in winter
- **THEN** the piece for winter is played

### Requirement: Player can turn the sound off

A button and the key M SHALL switch between all sound, effects without music, and silence. The game SHALL remember the choice in the browser.

#### Scenario: Come back

- **WHEN** the player has chosen silence and opens the game again
- **THEN** the game is silent

### Requirement: Sound respects the browser

Sound SHALL start only after the first tap or key and SHALL stop while the page is hidden. The game SHALL work without sound where the browser offers none.

#### Scenario: Change to another tab

- **WHEN** the player changes to another tab
- **THEN** the game is silent until the player comes back

### Requirement: Birds and hens have voices

Ravens, crows, magpies, pigeons, storks, owls and hens SHALL be heard when they are near.

#### Scenario: Come close to a rooster

- **WHEN** a rooster near the player crows
- **THEN** its voice is heard
