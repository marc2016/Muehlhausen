## MODIFIED Requirements

### Requirement: Works without a mail server

Without a mail server the game SHALL work, SHALL not offer what needs mail, and SHALL tell admins which settings are missing and let them enter these.

#### Scenario: Nothing set

- **WHEN** no mail server is set
- **THEN** players register and play, their addresses stay unconfirmed, and the admin area names the missing settings and offers the form for them

## ADDED Requirements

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
