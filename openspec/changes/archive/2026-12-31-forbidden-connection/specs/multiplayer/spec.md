# Spec Delta

## MODIFIED Requirements

### Requirement: Playing without a server

The game SHALL stay playable when the server is not reachable or the browser forbids the connection. When the server was only not reachable, the game SHALL reconnect on its own.

#### Scenario: Server restarts

- **WHEN** the server stops while a player walks and starts again later
- **THEN** the player can walk on the whole time, the others disappear, and they come back after the restart without reloading

#### Scenario: Forbidden connection

- **WHEN** the browser does not let the page open a connection
- **THEN** the map appears, the display says that the game is offline, and the player can walk
