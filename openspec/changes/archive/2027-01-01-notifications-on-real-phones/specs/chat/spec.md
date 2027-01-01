## MODIFIED Requirements

### Requirement: Friends write to each other alone

The chat SHALL have a second tab for messages that only friends read. Friends are two players who both have each other on their list of friends. The server SHALL send such a message only to the friends of the writer who are in the village or get notifications on their devices, and to the writer, and SHALL decide so anew for each message. The rules for all messages about their length, plain text, too many messages, muting, hiding and storing SHALL hold for these, too.

#### Scenario: A friend and a stranger

- **WHEN** a player writes to friends while a friend and a stranger are in the village
- **THEN** the friend sees the message under "Freunde", and the stranger's game does not receive it

#### Scenario: Added by one side only

- **WHEN** a player writes to friends and has added somebody who has not added them, or the other way round
- **THEN** that one does not receive the message

#### Scenario: Taken off the list

- **WHEN** a player takes a friend off their list
- **THEN** neither receives the other's next message to friends

#### Scenario: No friend is there

- **WHEN** a player writes to friends, none is in the village and none gets notifications
- **THEN** the game says so and the player keeps the text
