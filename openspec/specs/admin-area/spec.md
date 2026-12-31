# admin-area Specification

## Purpose

Defines the page on which admins and moderators manage the game without playing it.

## Requirements

### Requirement: An admin area outside of the game
There SHALL be a page at `/admin/` where admins and moderators sign in with their account and manage the game without playing it, on a computer and on a phone. Whoever is signed in to the game SHALL be signed in there too. Players SHALL see nothing there.

#### Scenario: Open it
- **WHEN** an admin opens `/admin/` and signs in
- **THEN** the overview appears, and the game does not start

#### Scenario: Moderator
- **WHEN** a moderator opens it
- **THEN** only the overview and the players are offered, without mail addresses

#### Scenario: First admin
- **WHEN** a player signs in there and enters the server's admin code
- **THEN** the player is an admin and sees the admin area

### Requirement: Overview
The overview SHALL show how many accounts there are, how many are new, how many players came today and are in the village now, the new accounts of the last 30 days, and the state of the server and of its mail.

#### Scenario: Look at the overview
- **WHEN** two players are in the village
- **THEN** the overview says 2

### Requirement: Manage the village, the notes and the settings
Admins SHALL be able to set the season and the time, to read, copy and delete the notes made in the game, and to stop or allow new accounts.

#### Scenario: Set the time
- **WHEN** an admin sets the season to winter in the admin area
- **THEN** all games show winter at once

### Requirement: Log
The server SHALL keep for 180 days which admin or moderator changed what, and SHALL show it to admins. After an account is deleted, the log SHALL no longer name it.

#### Scenario: Player blocked
- **WHEN** a moderator blocks a player
- **THEN** the log names the moderator, the player and the time

### Requirement: The admin area inside the game

Admins and moderators SHALL be able to open the admin area over the running game from the account on the phone, and admins also from the admin menu of the game. The game SHALL go on below it, and closing it SHALL lead back to where the player was.

#### Scenario: Open and close it

- **WHEN** an admin presses "Admin-Bereich" in the game and then "Zurück zum Spiel" or Escape
- **THEN** the admin area appears and goes away again without the game being loaded anew

#### Scenario: Link to the game

- **WHEN** an admin presses "Zum Spiel" within the admin area that is open in the game
- **THEN** it closes, and no second game starts

#### Scenario: Players

- **WHEN** a player who is neither admin nor moderator opens the account
- **THEN** there is no way to the admin area
