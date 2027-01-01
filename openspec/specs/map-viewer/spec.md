# map-viewer Specification

## Purpose

Defines the page on which the owner and Claude look at the map together.

## Requirements

### Requirement: The map can be looked at alone

The viewer SHALL show the map of the game without vehicles, animals and people, and SHALL let the owner move and zoom it by finger, mouse, trackpad and key. It SHALL work without a server of the game.

#### Scenario: Look at the whole map

- **WHEN** the owner zooms out as far as possible
- **THEN** the whole map is there at once

### Requirement: The cross marks points

The viewer SHALL show a cross in the middle with its coordinates in whole metres and the street. Tapping the cross SHALL keep a numbered point there, to which a short text can be added and which can be deleted.

#### Scenario: Mark a mistake

- **WHEN** the owner taps the cross and writes what is wrong
- **THEN** the point has a number, its coordinates and the text

#### Scenario: Tap beside the cross

- **WHEN** the owner taps another spot of the map
- **THEN** the map moves until the spot is below the cross, and no point is kept

### Requirement: Claude reads along

The viewer SHALL keep the points and what is in view in the database of its artifact, and SHALL go to the place that Claude shows there. It SHALL say whether Claude can read along.

#### Scenario: Ask about a point

- **WHEN** the owner has marked a point and asks Claude about it
- **THEN** Claude finds its coordinates, street and text in the database

#### Scenario: No database

- **WHEN** the database does not answer
- **THEN** the page says that Claude cannot read along, and the map can still be used
