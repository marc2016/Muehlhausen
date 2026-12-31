## ADDED Requirements

### Requirement: The title screen has quiet music

The title screen SHALL play the music of the season and the time of day, more quietly than on the map. When the game starts, the piece SHALL go on and become as loud as the music on the map. A button on the title and the key M SHALL turn the music on and off without starting the game, and the game SHALL remember the choice.

#### Scenario: Turn on the music on the title

- **WHEN** the browser has refused sound so far and the player taps the music button on the title
- **THEN** quiet music begins and the title stays

#### Scenario: Turn off the music on the title

- **WHEN** music plays on the title and the player taps the music button
- **THEN** the music stops and stays off on the map

## MODIFIED Requirements

### Requirement: Sound respects the browser

Sound SHALL start as soon as the browser allows it, at the latest with the first tap or key after which it does, and SHALL stop while the page is hidden. The game SHALL work without sound where the browser offers none.

#### Scenario: Change to another tab

- **WHEN** the player changes to another tab
- **THEN** the game is silent until the player comes back

#### Scenario: The browser wants a tap first

- **WHEN** the browser refuses sound when the game opens
- **THEN** the sound starts with the first tap or key
