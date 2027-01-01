# delivery-pipeline Specification

## ADDED Requirements

### Requirement: The game is started in a browser

The check SHALL start the built game in a browser with the screen of a phone and without the backend, and SHALL fail when the map does not appear or an error is thrown. No image SHALL be published after such a failure.

#### Scenario: Start without a server

- **WHEN** the title is tapped and no server answers
- **THEN** the map appears and no error is thrown

#### Scenario: Forbidden connection

- **WHEN** the browser throws an error because the page may not open a connection
- **THEN** the map appears all the same

#### Scenario: Turn the phone

- **WHEN** the screen is turned to landscape and back
- **THEN** the controller stays in view and keeps its size

### Requirement: A much slower game is noticed

The check SHALL fail when the time from the tap to the map, or the game's own work per frame while standing, walking or at the furthest zoom, exceeds a limit. The limits SHALL leave room for the differences between machines, and a single slow measurement SHALL NOT fail the check.

#### Scenario: Start four times slower

- **WHEN** a change makes the start take four times as long
- **THEN** the check fails and names the measurement and its limit

#### Scenario: Busy machine

- **WHEN** a measurement exceeds its limit once and stays below it when it is repeated
- **THEN** the check passes
