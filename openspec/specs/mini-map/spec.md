# mini-map Specification

## Purpose

Defines the small map that shows players where in the village they are.

## Requirements

### Requirement: Mini map shows the surroundings

While the player is outside, the game SHALL show a small map of the surroundings with streets, paths, water, woods, fields, the railway and buildings at the positions they have on the map, with north at the top.

#### Scenario: Look for a street

- **WHEN** a street runs near the player but outside the view
- **THEN** the mini map shows it in the direction in which it lies

### Requirement: Mini map shows the player

The mini map SHALL mark where the player is and SHALL move along, without showing anything beyond the edge of the map.

#### Scenario: Walk through the village

- **WHEN** the player walks on
- **THEN** the mini map moves along and the mark stays in the middle

#### Scenario: Walk to the edge of the map

- **WHEN** the player comes to the edge of the map
- **THEN** the mini map stops there and the mark moves towards its edge

### Requirement: Mini map opens a map of the village

A tap on the mini map SHALL open a map of the whole village that marks the player, names the street at a touched place and fits on the screen. The mini map SHALL show that it can be opened.

#### Scenario: Look at the whole village

- **WHEN** a player taps the mini map
- **THEN** the whole village is visible with a mark where the player is

#### Scenario: Find a street

- **WHEN** a player touches a street on the large map
- **THEN** its name is shown

#### Scenario: Go on playing

- **WHEN** a player closes the large map
- **THEN** the character stands where it stood before

### Requirement: Mini map covers no other display

The mini map SHALL NOT cover other displays, on desktops and on phones.

#### Scenario: Play on a phone

- **WHEN** a player holds a phone upright or sideways
- **THEN** the mini map, the place, the help and the credit are all fully visible, unless the player has hidden them

### Requirement: Maps show other players

The mini map and the map of the village SHALL mark the other players where they are, also while they move, and SHALL remove the mark of a player who leaves.

#### Scenario: Look for somebody

- **WHEN** a player opens the map of the village while another player walks
- **THEN** the mark of the other player moves along

### Requirement: Maps show the goal of an errand

While the player has an errand, both maps SHALL mark its goal. A goal outside the mini map SHALL appear at the edge in its direction.

#### Scenario: Goal far away

- **WHEN** a player accepts an errand whose goal is outside the mini map
- **THEN** an arrow at the edge of the mini map shows the direction

#### Scenario: Errand done

- **WHEN** the player hands over what they carry
- **THEN** the arrow disappears
