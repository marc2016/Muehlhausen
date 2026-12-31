# debug-display Specification

## Purpose

Defines what admins see about how the game runs on their device, and where there may be problems.

## Requirements

### Requirement: Admins see how smoothly the game runs

The game SHALL let an admin open and close a display of the frames per second and the longest frame of the last seconds, and SHALL keep it up to date while the admin plays, also inside houses.

#### Scenario: Open the display

- **WHEN** an admin presses "Anzeigen" under "Debug-Informationen" in the admin menu
- **THEN** the frame rate appears above the map and the character can still walk

#### Scenario: Reload the page

- **WHEN** an admin reloads the page with the display open
- **THEN** it is open again

#### Scenario: Come back from another app

- **WHEN** the page was in the background for a while
- **THEN** that time does not count as a stutter

### Requirement: The display names possible problems

The display SHALL say in plain German what may be a problem and, where the game can tell, its cause: a low frame rate, stutters, errors of the program, a missing or slow connection, drawing without the graphics chip and much graphics memory. It SHALL say so when there is none.

#### Scenario: A part of the game is slow

- **WHEN** the frame rate is low because drawing the ground takes most of the time
- **THEN** the display says that the game stutters and names the ground

#### Scenario: Stutters some time ago

- **WHEN** the game stuttered at least five times since the display was opened, but not in the last seconds
- **THEN** the display says how often, where it was worst and why

#### Scenario: The device limits the frame rate

- **WHEN** the game runs at a steady 30 frames per second with little work
- **THEN** the display names a limit of the device, such as the power saving mode

#### Scenario: Everything is fine

- **WHEN** none of these is found
- **THEN** the display says that no problems were found

#### Scenario: Playing without a server

- **WHEN** the game runs without an account, as in the preview
- **THEN** the missing connection is not called a problem

### Requirement: The figures can be looked at and passed on

The display SHALL show on demand the time each part of a frame takes, the streets with stutters since it was opened, the number of things in the scene, the graphics memory, the memory of kept pictures, the graphics, the connection, the last error, the place and the version, and SHALL let the admin copy them as text.

#### Scenario: Find the slow place

- **WHEN** the game stuttered in the Heerener Straße while the display was open
- **THEN** the figures name that street with the longest frame there

#### Scenario: Copying is refused

- **WHEN** the browser does not allow copying
- **THEN** the text is selected for copying by hand

### Requirement: Only admins see the display

The game SHALL offer the display only to admins, and SHALL not measure anything while it is closed, except that it keeps errors of the program.

#### Scenario: Play without being an admin

- **WHEN** a player who is no admin plays
- **THEN** there is no admin menu to open it from
