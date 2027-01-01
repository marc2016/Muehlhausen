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
Admins SHALL be able to set the season and the time, to read, copy and delete the notes made in the game, to stop or allow new accounts, and to set up the mail server and try it with a test mail.

#### Scenario: Set the time
- **WHEN** an admin sets the season to winter in the admin area
- **THEN** all games show winter at once

#### Scenario: Try the mail server
- **WHEN** an admin saves the mail server and sends a test mail
- **THEN** the page shows whether the mail server took it, or what it answered

### Requirement: Log
The server SHALL keep for 180 days which admin or moderator changed what and when it started, and for 30 days what players did with their accounts and when and how long they were in the village. It SHALL show this to admins only, who can filter it by kind and search it for a nickname. It SHALL NOT contain chat messages or mail addresses. After an account is deleted, the log SHALL no longer name it, and what its player did SHALL be gone.

#### Scenario: Player blocked
- **WHEN** a moderator blocks a player
- **THEN** the log names the moderator, the player and the time

#### Scenario: Visit
- **WHEN** a player is in the village for 25 minutes and loses the connection for a moment meanwhile
- **THEN** the log has one entry that names the player, when they came and the 25 minutes

#### Scenario: Somebody guesses a password
- **WHEN** a wrong password is entered for an account until the server refuses further tries
- **THEN** the log says once for which account

#### Scenario: Search
- **WHEN** an admin chooses the accounts and enters a part of a nickname
- **THEN** only entries on accounts with this nickname appear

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

### Requirement: Give Taler
Admins SHALL be able to give a player between 1 and 10,000 Taler at once, from the admin menu of the game and from the admin area. Moderators and players SHALL NOT be able to. The log SHALL say who gave how many to whom.

#### Scenario: From the admin menu
- **WHEN** an admin chooses Anna and 50 Taler in the admin menu
- **THEN** Anna has 50 Taler more, and the log names the admin, Anna and the 50 Taler

#### Scenario: Moderator
- **WHEN** a moderator asks the server to give Taler
- **THEN** it refuses

### Requirement: Statistics
The admin area SHALL show admins charts for the last 7 days, 30 days or 12 months: players per day, time played per day, time played by weekday and hour, visits by length, time at the wheel by kind of vehicle, and the number of accounts. Each chart SHALL also be there as a list. The server SHALL keep only sums for them, without names, for at most 400 days.

#### Scenario: Look at the statistics
- **WHEN** an admin opens "Statistik" after Anna was in the village for 25 minutes today
- **THEN** today has one player and 25 minutes, and one visit of 15 to 30 minutes is shown

#### Scenario: Vehicles
- **WHEN** a player drives a tractor for ten minutes
- **THEN** tractors have ten minutes more, and nothing says who drove

#### Scenario: Account deleted
- **WHEN** the account of a player is deleted
- **THEN** the sums of the days before stay as they are

#### Scenario: Moderator
- **WHEN** a moderator opens the admin area
- **THEN** the statistics are not offered, and the server refuses them
