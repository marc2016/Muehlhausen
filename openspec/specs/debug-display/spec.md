# debug-display Specification

## Purpose

Defines what admins see about how the game runs on their device, and where there may be problems.

## Requirements

### Requirement: Admins see how smoothly the game runs

The game SHALL let an admin open and close a display of the frames per second and the longest frame of the last seconds, and SHALL keep it up to date while the admin plays, also inside houses. It SHALL list waits of more than a second in which the browser asked for no frames, but the page was not frozen, as pauses of the browser and not as stutters.

#### Scenario: Open the display

- **WHEN** an admin presses "Anzeigen" under "Debug-Informationen" in the admin menu
- **THEN** the frame rate appears above the map and the character can still walk

#### Scenario: Reload the page

- **WHEN** an admin reloads the page with the display open
- **THEN** it is open again

#### Scenario: Come back from another app

- **WHEN** the page was in the background for a while
- **THEN** that time does not count as a stutter

#### Scenario: The browser pauses the frames

- **WHEN** the browser asks for no frames for 30 seconds, but the page keeps running
- **THEN** the figures list a pause of the browser with its length, and it does not count as a stutter

#### Scenario: The page is frozen

- **WHEN** nothing in the page runs for several seconds
- **THEN** it counts as a stutter

#### Scenario: Stutter while the map is built

- **WHEN** a frame takes long while the map is still dark
- **THEN** the figures list it under "Aufbau der Karte", and it does not count among the stutters since the display was opened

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

### Requirement: Admins can halve the drawing size
The admin menu SHALL offer to draw half as many pixels each way, remembered on the device, and to switch back. The debug display SHALL say when it is on.

#### Scenario: Comparing on a phone
- **WHEN** an admin chooses "Halbe Auflösung"
- **THEN** the game starts again and draws a quarter of the pixels, enlarged without blur
- **AND** the copied debug values name the half size

### Requirement: The game measures itself on a device

The admin menu SHALL offer a measurement that needs no further touch: the same flight over the village, near and from as far away as possible, in an evening thunderstorm at full and at half the drawing size, and on a sunny summer day at full size, each after a new start of the page. At the end it SHALL show the frames per second, the longest frame, the stutters, the work and the highest memory of each flight as one text to copy. It SHALL change nothing for other players, and SHALL put the drawing size and the address back.

#### Scenario: Measure on a phone

- **WHEN** an admin chooses "Messen" and lays the phone down
- **THEN** after about four minutes the results of all flights are on the screen and can be copied

#### Scenario: The browser closes the page

- **WHEN** the browser reloads the page during a flight because it takes too much memory
- **THEN** the measurement goes on with the next flight, and the result says that the page was closed

#### Scenario: Stop it

- **WHEN** the admin stops the measurement
- **THEN** the game starts as it was before
