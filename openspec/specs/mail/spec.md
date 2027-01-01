# mail Specification

## Purpose

Defines mail addresses, links for forgotten passwords and letters from admins to players.

## Requirements

### Requirement: A confirmed mail address
Only after the link sent to an address was opened SHALL anything else be sent to it. A confirmed address SHALL belong to one account only, and replacing an address SHALL need the password.

#### Scenario: Confirm the address
- **WHEN** a player opens the link in the mail and presses the button
- **THEN** the address is confirmed

#### Scenario: Another address
- **WHEN** a player replaces a confirmed address
- **THEN** the former one counts until the link sent to the new one is opened

#### Scenario: Address of somebody else
- **WHEN** a second account wants to confirm an address that is confirmed for another
- **THEN** the page says that it is taken, and the first account keeps it

### Requirement: Forgotten password
Whoever enters a name or a confirmed address SHALL get a mail with a link that sets a new password. The link SHALL work once and for one hour. The answer SHALL NOT tell whether there is such an account.

#### Scenario: New password
- **WHEN** a player opens the link and enters a new password
- **THEN** the player can sign in with it, and all devices are signed out

#### Scenario: Unknown name
- **WHEN** somebody enters a name that does not exist or has no address
- **THEN** the page answers as always, and no mail is sent

#### Scenario: Old link
- **WHEN** the link was used or is older than one hour
- **THEN** the page says so and offers to send another

#### Scenario: Too many
- **WHEN** somebody asks for the same account more than three times within an hour
- **THEN** no further mail is sent

### Requirement: Letters to players
Admins SHALL be able to send a mail to one player, to all players who want news, or to all with an address, and SHALL see for each letter how many were sent and which failed. News SHALL go only to players who asked for them, and SHALL have a link that ends them. Blocked accounts SHALL get no letters.

#### Scenario: Send news
- **WHEN** an admin sends news
- **THEN** every player who wants them gets one mail that shows no other recipient

#### Scenario: End the news
- **WHEN** a player opens the link at the end of the news and confirms
- **THEN** the player gets no more, without having to sign in

#### Scenario: Mail server away
- **WHEN** the mail server does not accept a mail
- **THEN** the server tries again twice, and then shows the mail as failed and lets the admin send it again

### Requirement: Works without a mail server
Without a mail server the game SHALL work, SHALL not offer what needs mail, and SHALL tell admins which settings are missing and let them enter these.

#### Scenario: Nothing set
- **WHEN** no mail server is set
- **THEN** players register and play, their addresses stay unconfirmed, and the admin area names the missing settings and offers the form for them

### Requirement: Mail server set in the admin area
Admins SHALL be able to set the address of the game, the mail server, its port, encryption, user, password and the sender in the admin area. They SHALL count at once, without a restart, and instead of all those in `.env`, until an admin removes them. The server SHALL never give the password back, and SHALL ask for it again when the server or the user changes or the encryption is switched off.

#### Scenario: Set up the mail server
- **WHEN** an admin saves complete settings on a server without mail
- **THEN** the next test mail goes through that mail server, and the log says who changed the settings but not the password

#### Scenario: Keep the password
- **WHEN** an admin changes only the sender and leaves the password empty
- **THEN** the stored password stays

#### Scenario: Another server without the password
- **WHEN** an admin enters another mail server and leaves the password empty
- **THEN** the server refuses and keeps the former settings

#### Scenario: Back to the file
- **WHEN** an admin removes the settings
- **THEN** those in `.env` count again

#### Scenario: Moderator
- **WHEN** a moderator reads or changes the settings
- **THEN** the server refuses

### Requirement: Mails look like the game
Every mail SHALL begin with the logo above the village in its present season, and SHALL carry this picture itself instead of loading it. Mails SHALL be readable on phones and computers, without pictures, and as plain text.

#### Scenario: Season
- **WHEN** a mail is sent while it is autumn in the village
- **THEN** its picture shows the village in autumn with the logo

#### Scenario: No pictures
- **WHEN** a mail program shows no pictures
- **THEN** the name of the game, the text and the button are still there

#### Scenario: Button does not work
- **WHEN** a mail has a button
- **THEN** the address behind it also stands below it in words
