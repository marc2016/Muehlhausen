# debug-display Specification Delta

## MODIFIED Requirements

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
