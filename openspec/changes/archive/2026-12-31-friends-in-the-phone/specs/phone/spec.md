## MODIFIED Requirements

### Requirement: The phone holds the apps

A button above the one of the bag and the key P SHALL take out a phone that shows the map of the village, the tasks, the photos, the tents, the sound, the options, the chat while there is a connection, the friends and the account of a player who is signed in and, for admins, the notes and the admin menu. The first screen SHALL show the place and the time.

#### Scenario: Open the map

- **WHEN** a player on a phone taps "Karte"
- **THEN** the map of the village is on the screen of the phone, and can be scrolled and shown as a whole

#### Scenario: Turn the music off

- **WHEN** a player taps the sound
- **THEN** the first screen stays and names the new choice

#### Scenario: Ordinary player

- **WHEN** a player who is no admin takes out the phone
- **THEN** it offers neither notes nor the admin menu

#### Scenario: Playing without an account

- **WHEN** the game runs without a server
- **THEN** the phone has no app for friends
