# camping Specification

## Purpose

Defines the camp a player pitches: its fire, sleeping, the guitar, the stars, and how others see and use it.

## Requirements

### Requirement: Pitch a tent
On foot the player SHALL be able to choose one of three tents and one of five colours and to pitch it where they stand, with the key Z, from the bag or with the phone. The tent, a fireplace, two logs and a table with a camping stove SHALL then stand there. If there is no room for them, or there is a road, a track, water or a field, the game SHALL look close by, and otherwise say that there is no room.

#### Scenario: Pitch on a meadow
- **WHEN** the player chooses a tent on an open meadow
- **THEN** the camp stands around the player, and nobody walks or drives through the tent

#### Scenario: No room
- **WHEN** the player tries it in the middle of a street without a free place close by
- **THEN** nothing is pitched, and the game says to try a meadow

### Requirement: One camp each
A player SHALL have at most one camp. It SHALL be kept with the saved game, be shown on the maps, and be taken down at the tent, from the dialog, or by pitching another.

#### Scenario: Come back
- **WHEN** the player leaves the game and returns
- **THEN** the camp still stands

### Requirement: Campfire

The player SHALL be able to light the fire with three pieces of firewood and to add more. It SHALL burn for five minutes for every lighting or adding, shine at night and crackle. Firewood SHALL be found under trees near the player's own camp, also by felling them with the axe, up to 30 pieces at a time. Trees that were felled SHALL have none until they are grown again.

#### Scenario: No wood

- **WHEN** the player wants to light the fire with too little wood
- **THEN** the game says to look under trees nearby

#### Scenario: Wood from the axe

- **WHEN** the player has felled a tree
- **THEN** the logs light the fire like any other firewood

### Requirement: Sleep in the tent
The player SHALL be able to sleep in any tent. The figure SHALL then be inside, and the tent SHALL glow at night. After five seconds the player SHALL be rested, so that sprinting uses up half as much stamina for five minutes. Walking or the button SHALL end the sleep.

#### Scenario: Rested
- **WHEN** the player sleeps for five seconds and gets up
- **THEN** sprinting lasts twice as long for five minutes

### Requirement: Evenings at the fire
Players SHALL be able to sit on the logs, two on each, and to play the guitar there. At night they SHALL be able to look at the stars, with the Big Dipper and shooting stars that are counted.

#### Scenario: Look at the stars by day
- **WHEN** the player sits on a log by day
- **THEN** looking at the stars is not offered

### Requirement: Camps of others
Others SHALL see a player's camp, its fire, and whether the player sleeps, roasts, cooks or plays the guitar. Everybody SHALL be able to use the seats, the fire, the stove and the tent of any camp.

#### Scenario: Roast together
- **WHEN** another player's fire burns
- **THEN** the player can sit down at it and roast food from their own pantry

### Requirement: Gear from the shop
Only a player who has bought a tent in the village shop SHALL be able to pitch one. The table of a camp SHALL show a camping stove only if the owner of the camp has bought one, also to others.

#### Scenario: No tent yet
- **WHEN** a player without a tent wants to camp
- **THEN** the game says where to get one

#### Scenario: No stove yet
- **WHEN** a player without a stove wants to cook at their own table
- **THEN** the table is empty, and the game says where to get a stove

### Requirement: Cask at the camp

A cask that was filled at the campfire SHALL stand beside the tent, also for others, until it is tapped, and SHALL move with the camp.

#### Scenario: Brew at the fire
- **WHEN** the player has brewed at the campfire
- **THEN** a cask stands beside the tent
