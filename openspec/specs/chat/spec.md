# chat Specification

## Purpose

Defines how players write to each other, and what protects them from others.

## Requirements

### Requirement: Players write to each other
While a player is connected to the village, the game SHALL let them write messages of up to 200 characters to everybody who is connected, and SHALL show each message with the nickname of its writer. Without a connection the game SHALL NOT offer the chat.

#### Scenario: Two players
- **WHEN** a player writes a message
- **THEN** all players in the village see it with that player's nickname in less than a second

#### Scenario: Inside a house
- **WHEN** a player is inside a house
- **THEN** they can still read and write

#### Scenario: Connection lost
- **WHEN** the connection is lost while the chat is open
- **THEN** the chat says so, and what was typed stays

### Requirement: Messages do not get in the way
A new message of somebody else SHALL be a notification of the phone, which opens the chat when tapped and has a button to answer, and for a friend in the village one that leads to them. Missed messages SHALL be counted on the chat's app on the phone. On small screens the chat SHALL have no button of its own unless the player chooses one, SHALL NOT cover the controller while it is closed, and players SHALL be able to switch the appearing messages off. While a player types, keys SHALL NOT move the figure.

#### Scenario: On a phone
- **WHEN** somebody writes while the chat is closed
- **THEN** the message appears and goes away again, and the button of the phone counts it until the chat was opened

#### Scenario: Typing
- **WHEN** a player presses Enter while walking and types
- **THEN** the chat opens, the figure stops and the letters only appear in the chat

### Requirement: Messages are plain text
The game SHALL show messages as text and never as part of the page. The server SHALL replace line breaks and control characters and remove invisible formatting characters.

#### Scenario: Somebody writes HTML
- **WHEN** a message contains `<img src=x onerror=alert(1)>`
- **THEN** everybody sees exactly these characters

### Requirement: Nobody floods the chat
The server SHALL pass on at most five messages of an account in ten seconds, on all its devices together, and SHALL tell the writer when a message was too much.

#### Scenario: Too fast
- **WHEN** a player sends six messages at once
- **THEN** the others see five, and the writer is told to wait and keeps the text

### Requirement: Moderators mute players
Moderators SHALL be able to mute players, and admins everybody but themselves, for up to 30 days and to end that early. A muted player SHALL be able to read and play on, and SHALL be told how long it lasts when they write. Muting or blocking somebody SHALL remove what they wrote from all open games.

#### Scenario: Insult
- **WHEN** a moderator mutes the writer of a message for an hour
- **THEN** that writer's messages disappear for everybody, and new ones do not arrive for an hour

#### Scenario: Not allowed
- **WHEN** a player tries to mute somebody, or a moderator tries to mute an admin
- **THEN** the server refuses with 403

### Requirement: Players hide others for themselves
Every player SHALL be able to hide another player's messages for themselves and to show them again. The choice SHALL stay in the browser and hold after a new connection and a new nickname. The hidden player SHALL NOT learn of it.

#### Scenario: Hide somebody
- **WHEN** a player hides another
- **THEN** that player's old and new messages are gone for the one, and all others still see them

### Requirement: Messages are not stored
The server SHALL NOT store messages or write them to its log. The game SHALL keep the last 100 only until it is closed.

#### Scenario: Joining later
- **WHEN** a player joins after a message was written
- **THEN** they do not see it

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

### Requirement: The player knows who reads
Each tab SHALL say whom its messages reach. The tab for friends SHALL name the friends who are in the village, and those in the village whom the player has added but who have not added the player. A new message of a friend over the map SHALL be recognizable as one to friends and open their tab when tapped. What was typed but not sent SHALL stay in its tab, and missed messages SHALL be counted for each tab.

#### Scenario: Change the tab while typing
- **WHEN** a player types a text for friends and changes to the tab for all
- **THEN** the field there does not contain that text, and it is there again after changing back

#### Scenario: Somebody has not agreed yet
- **WHEN** Ben is in the village and has not added the player who has added him
- **THEN** the tab says that Ben has to add the player first
