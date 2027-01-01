# coordinates Specification

## Purpose

Defines how admins read where something is on the map, to tell others.

## Requirements

### Requirement: Admins read the coordinates of a place

The game SHALL let an admin show coordinates in whole metres from the top left of the map, as in `world.json`, together with the street. They SHALL be those of the character, or of the middle of the view while the admin looks around or through binoculars. Places west of the origin SHALL have a negative x.

#### Scenario: Walk through the village

- **WHEN** an admin has the coordinates open and walks
- **THEN** they follow the character

#### Scenario: Look around

- **WHEN** an admin moves the view away from the character
- **THEN** the coordinates are those of the middle of the view, which a small ring marks

### Requirement: A tap names a spot

While the coordinates are open, a short tap on the village SHALL mark the spot with a ring and show its coordinates. Steering and dragging SHALL NOT mark anything. The mark SHALL go away when the admin taps the coordinates or the spot leaves the view.

#### Scenario: Tap a sign

- **WHEN** an admin taps a sign in the village
- **THEN** a ring marks it and its coordinates and street are shown

#### Scenario: Go back to the character

- **WHEN** an admin taps the coordinates
- **THEN** the ring goes away and the coordinates are those of the character

### Requirement: Coordinates are turned on and off

The admin menu SHALL turn the coordinates on and off, remembered on the device. They SHALL be off at first, but on where there are no accounts, as in the preview. Players who are no admins SHALL NOT see them.

#### Scenario: Open the preview

- **WHEN** the owner opens the preview for the first time
- **THEN** the coordinates are shown without any setting

#### Scenario: Play without being an admin

- **WHEN** a player who is no admin plays
- **THEN** there are no coordinates, and a tap marks nothing
