## MODIFIED Requirements

### Requirement: The server protects itself

The server SHALL limit the number of players and of the connections of one account, SHALL let an account play on five devices at once, SHALL close connections that send invalid messages, far more than a game sends or no longer answer, and SHALL NOT let one slow connection delay the others.

#### Scenario: Server is full

- **WHEN** a player connects while the highest number of players is reached
- **THEN** the server closes this connection, and the game goes on offline

#### Scenario: Reason of a close

- **WHEN** the server closes a connection while another message to it is on its way
- **THEN** the game learns why it was closed

#### Scenario: Invalid message

- **WHEN** a client sends something that is not a valid message
- **THEN** the server closes that connection and the other players notice nothing

#### Scenario: Many devices

- **WHEN** an account opens a sixth connection while five others answer
- **THEN** the server closes the new one with the code 4002

#### Scenario: Lost connection

- **WHEN** an account opens a sixth connection and one of the others has not answered the last ping
- **THEN** that one makes room for the new one
