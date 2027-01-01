## ADDED Requirements

### Requirement: Friends write to each other alone

The chat SHALL have a second tab for messages that only friends read. Friends are two players who both have each other on their list of friends. The server SHALL send such a message only to the friends of the writer who are in the village and to the writer, and SHALL decide so anew for each message. The rules for all messages about their length, plain text, too many messages, muting, hiding and storing SHALL hold for these, too.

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

- **WHEN** a player writes to friends and none is in the village
- **THEN** the game says so and the player keeps the text

### Requirement: The player knows who reads

Each tab SHALL say whom its messages reach. The tab for friends SHALL name the friends who are in the village, and those in the village whom the player has added but who have not added the player. A new message of a friend over the map SHALL be recognizable as one to friends and open their tab when tapped. What was typed but not sent SHALL stay in its tab, and missed messages SHALL be counted for each tab.

#### Scenario: Change the tab while typing

- **WHEN** a player types a text for friends and changes to the tab for all
- **THEN** the field there does not contain that text, and it is there again after changing back

#### Scenario: Somebody has not agreed yet

- **WHEN** Ben is in the village and has not added the player who has added him
- **THEN** the tab says that Ben has to add the player first
