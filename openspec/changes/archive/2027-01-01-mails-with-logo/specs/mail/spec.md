## ADDED Requirements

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
