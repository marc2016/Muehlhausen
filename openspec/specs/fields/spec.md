# fields Specification

## Purpose

Defines how farm machines change the ground of fields and meadows.

## Requirements

### Requirement: Machines change the ground
A machine at work SHALL change the ground across its width while it moves forwards, and only on land that it is made for. Roads, paths and water SHALL stay as they are.

#### Scenario: Plough a field
- **WHEN** a tractor pulls a lowered plough over a field
- **THEN** furrows in the direction of the drive appear behind it

#### Scenario: Cross a road
- **WHEN** a machine at work crosses a road
- **THEN** the road does not change

### Requirement: Work has an order
The game SHALL allow seed only on soil without standing crops, straw only where corn was reaped, and a swath only where grass was mown.

#### Scenario: Sow into ripe corn
- **WHEN** a seed drill goes through standing corn
- **THEN** nothing is sown

#### Scenario: Make hay
- **WHEN** a meadow is mown, raked and driven over with the loader wagon
- **THEN** the grass lies flat, then in a row, and then is gone

### Requirement: The baler makes bales
The baler SHALL take up straw or grass that lies on the ground and SHALL drop a round bale after enough of it. Vehicles SHALL roll bales away.

#### Scenario: Press straw
- **WHEN** the baler goes along the straw behind the combine harvester
- **THEN** the straw is gone and bales stay on the field

### Requirement: Players see each other's work
Players who are online together SHALL see the traces that the machines of others leave.

#### Scenario: Another player ploughs
- **WHEN** another player ploughs a field in view
- **THEN** the furrows appear there too

### Requirement: Crops grow
What is sown SHALL grow in real time: green after one day, tall after two days and ripe after three. It SHALL do so in every season and while nobody plays. The field decides whether wheat, maize or beets grow.

#### Scenario: Come back later
- **WHEN** a player sows a field and comes back three days later
- **THEN** a ripe crop stands there that can be reaped

#### Scenario: Work on a growing crop
- **WHEN** somebody ploughs, harrows or sows where a crop still grows
- **THEN** the crop stays as it is

### Requirement: The soil is kept
The server SHALL keep ploughed, harrowed, sown and reaped ground and show it to all players. Ground without a crop SHALL go back to the normal field after three days, and a crop after fourteen days.

#### Scenario: Load the game again
- **WHEN** a player has ploughed and loads the game again
- **THEN** the furrows are still there

#### Scenario: A player far away
- **WHEN** a message names ground far from the player who sends it
- **THEN** the server ignores it
