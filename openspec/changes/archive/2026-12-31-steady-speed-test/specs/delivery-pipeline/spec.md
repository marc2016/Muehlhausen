## MODIFIED Requirements

### Requirement: A much slower game is noticed
The check SHALL fail when the time from the tap to the map, or the game's own work per frame while standing, walking or at the furthest zoom, exceeds a limit. The limits SHALL leave room for the differences between machines, and a single slow measurement SHALL NOT fail the check. What is drawn once when it comes into view SHALL be shown separately and SHALL NOT count as work per frame.

#### Scenario: Start four times slower
- **WHEN** a change makes the start take four times as long
- **THEN** the check fails and names the measurement and its limit

#### Scenario: Busy machine
- **WHEN** a measurement exceeds its limit once and stays below it when it is repeated
- **THEN** the check passes

#### Scenario: Zoom out
- **WHEN** the map has been zoomed out all the way
- **THEN** the work per frame is measured after what came into view has been drawn
