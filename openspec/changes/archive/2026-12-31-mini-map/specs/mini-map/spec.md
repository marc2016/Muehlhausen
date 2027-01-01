# mini-map Specification

## Purpose

Defines the small map that shows players where in the village they are.

## ADDED Requirements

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

### Requirement: Mini map leaves room

The mini map SHALL NOT cover other displays, on desktops and on phones, and SHALL NOT take touches away from walking.

#### Scenario: Play on a phone

- **WHEN** a player holds a phone upright or sideways
- **THEN** the mini map, the place, the help and the credit are all fully visible

#### Scenario: Start walking on the mini map

- **WHEN** a player puts a finger on the mini map and drags it
- **THEN** the character walks as anywhere else on the screen
