## ADDED Requirements

### Requirement: A confirmed mail address
Players SHALL be able to add, change and remove a mail address, when registering or later, also in accounts from before. An address SHALL count only after the link sent to it was opened, and changing it SHALL need the password.

#### Scenario: Add an address
- **WHEN** a player enters an address and opens the link in the mail
- **THEN** the address belongs to the account

#### Scenario: Not confirmed
- **WHEN** the link was not opened
- **THEN** the former address, if any, still counts, and nothing else is sent to the new one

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
Without a mail server the game SHALL work, SHALL not offer what needs mail, and SHALL tell admins which settings are missing.

#### Scenario: Nothing set
- **WHEN** no mail server is set
- **THEN** players register without an address, and the admin area names the missing settings
