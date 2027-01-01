## MODIFIED Requirements

### Requirement: The server protects itself

The server SHALL limit the number of players and of the connections of one account, SHALL let an account play on five devices at once, SHALL close connections that send invalid messages, far more than a game sends or no longer answer, and SHALL NOT let one slow connection delay the others.

#### Scenario: Server is full

- **WHEN** a player connects while the highest number of players is reached
- **THEN** the server closes this connection, and the game goes on offline

#### Scenario: Invalid message

- **WHEN** a client sends something that is not a valid message
- **THEN** the server closes that connection and the other players notice nothing

#### Scenario: Many devices

- **WHEN** an account opens a sixth connection while five others answer
- **THEN** the server closes the new one with the code 4002

#### Scenario: Lost connection

- **WHEN** an account opens a sixth connection and one of the others has not answered the last ping
- **THEN** that one makes room for the new one

### Requirement: Only players with an account get in

The server SHALL accept a connection to the shared map only from whoever is signed in, and SHALL close it when the account is blocked, deleted or gets a new password. After a player has changed the password, the browser in which they did so SHALL stay.

#### Scenario: Not signed in

- **WHEN** a connection is opened without a valid session
- **THEN** the server refuses it with 401

#### Scenario: Sent away

- **WHEN** an account is blocked while its player is on the map
- **THEN** the player is back at the title, and the others no longer see them
