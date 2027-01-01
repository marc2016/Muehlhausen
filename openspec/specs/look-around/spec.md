# look-around Specification

## Purpose

Defines how admins look at any part of the map without their character.

## Requirements

### Requirement: Admins look around the whole map

The game SHALL let an admin move the view over the whole map by dragging or by key and zoom as usual, while the character stays where it is. It SHALL show nothing beyond the map.

#### Scenario: Drag the map

- **WHEN** an admin has pressed "Umsehen" in the admin menu and drags the map
- **THEN** the map moves with the finger and the character does not walk

#### Scenario: Reach the edge

- **WHEN** an admin drags further than the edge of the map
- **THEN** the view stops at the edge and follows at once when they drag back

#### Scenario: Jump to a place

- **WHEN** an admin who looks around taps a place on the large map
- **THEN** the view moves there and the character stays where it is

#### Scenario: Begin inside a house

- **WHEN** an admin inside a house presses "Umsehen"
- **THEN** the character stands in front of the door and the view can be moved

### Requirement: The way back is one step

The game SHALL show a button that returns the view to the character, and the Escape key SHALL do the same.

#### Scenario: Go back

- **WHEN** an admin presses "Zurück zur Figur"
- **THEN** the character is in the middle again and can walk

### Requirement: The screen stays free while looking around

The game SHALL hide the controller, the bag, errands and other buttons for the character while an admin looks around, and SHALL ignore their keys. The phone and the key of the notes SHALL still work, so that a note can be written about what is in view.

#### Scenario: Look around on a phone

- **WHEN** an admin looks around on a phone, upright or sideways
- **THEN** no display covers another and the button back is reachable

### Requirement: Players cannot look around

The game SHALL offer looking around only to those who are signed in as admins.

#### Scenario: Play without being an admin

- **WHEN** a player who is no admin plays
- **THEN** the view stays with the character
