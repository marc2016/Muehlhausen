# accounts Specification

## Purpose

Defines how players register and sign in, which roles there are and what each may do.

## Requirements

### Requirement: Sign in before the game
On a server the game SHALL let players in only after they registered with a mail address, a nickname and a password, or signed in with the address or the nickname and the password, and SHALL keep them signed in for 90 days after their last visit. Whoever has an account without an address SHALL enter one before the game starts.

#### Scenario: New player
- **WHEN** somebody registers with a mail address, a free nickname and a password of at least 8 characters
- **THEN** the game starts, and on the next visit they need not sign in again

#### Scenario: No address
- **WHEN** somebody registers without a mail address
- **THEN** no account is made

#### Scenario: Account from before
- **WHEN** a player whose account has no address opens the game
- **THEN** the game asks for one, and then starts with the saved game

#### Scenario: Name taken
- **WHEN** somebody registers with a nickname that exists, also in other capitals
- **THEN** the game says so and no account is made

#### Scenario: Wrong password
- **WHEN** the name or the password is wrong
- **THEN** the game says so without telling which of them, and after ten wrong passwords for an account the server accepts none for 15 minutes

#### Scenario: No server
- **WHEN** the game finds no server, as in the preview
- **THEN** it starts without asking for a sign-in

### Requirement: Players manage their own account
The game SHALL let players sign out, change their password and delete their account, and SHALL say before registering what is stored.

#### Scenario: Change the password
- **WHEN** a player enters the old and a new password
- **THEN** the new one counts, and all other devices are signed out

#### Scenario: Delete the account
- **WHEN** a player confirms the deletion with the password
- **THEN** the account and its saved game are gone, from the server and from this browser

### Requirement: Roles
Every account SHALL have the role player, moderator or admin, and the server SHALL check it for each request. New accounts are players. Moderators SHALL be able to list accounts, find them by name, role and state, and block and mute players; admins SHALL also be able to block and mute moderators and other admins, give roles, change names, sign players out, send a link for a new password, set a new random password, delete accounts and stop or allow registering. Nobody SHALL be able to do this to their own account.

#### Scenario: Block a player
- **WHEN** a moderator blocks a player who is in the village
- **THEN** that player has to leave at once and cannot sign in until the block is lifted

#### Scenario: Forgotten password
- **WHEN** an admin sets a new password for a player
- **THEN** it is shown once, and the player can sign in with it

#### Scenario: Beyond the role
- **WHEN** a moderator tries to give a role or to block an admin
- **THEN** the server refuses with 403

#### Scenario: Registering stopped
- **WHEN** an admin stops new accounts
- **THEN** nobody can register, and existing players can still sign in

#### Scenario: Improper name
- **WHEN** an admin gives a player another free name
- **THEN** the player signs in with the new name and keeps the game

### Requirement: The first admin

Whoever is signed in and enters the server's admin code SHALL become an admin. The account menu SHALL offer the field for the code to whoever is no admin, and `#admin` at the end of the address SHALL open it.

#### Scenario: Right code

- **WHEN** a player opens "Konto" on the phone and enters the code
- **THEN** they are an admin from then on, on every device

#### Scenario: Wrong or missing code

- **WHEN** the code is wrong, or the server has none
- **THEN** the server refuses, and after ten wrong codes of an account it accepts none from this account for 15 minutes

### Requirement: Secrets stay secret
The server SHALL store passwords and sessions only as hashes, and pages of other sites SHALL NOT be able to act for a player.

#### Scenario: Look into the database
- **WHEN** somebody reads the database
- **THEN** they find no password and nothing with which they could sign in

### Requirement: Sign in with a passkey
Players SHALL be able to sign in with a passkey that belongs to their account, without entering a name or a password. The server SHALL accept it only from the game's own domain and only if the device checked the person.

#### Scenario: Passkey of the account
- **WHEN** a player presses "Mit Passkey anmelden" and confirms on their device
- **THEN** the game starts, and they stay signed in as with a password

#### Scenario: Unknown or removed passkey
- **WHEN** the passkey belongs to no account
- **THEN** the game says so and asks for the password

#### Scenario: Blocked account
- **WHEN** the account is blocked
- **THEN** the passkey does not let the player in either

#### Scenario: Browser without passkeys
- **WHEN** the browser does not support passkeys
- **THEN** the button is missing, and signing in with the password works as before

### Requirement: Players manage their passkeys
Players SHALL be able to add up to ten passkeys to their account with their password, see them with the device and the dates, and remove each of them.

#### Scenario: Add a passkey
- **WHEN** a player enters their password and confirms on their device
- **THEN** the passkey stands in the list and signs them in from then on

#### Scenario: Remove a passkey
- **WHEN** a player removes a passkey
- **THEN** nobody can sign in with it any more

### Requirement: Passkeys stay on the device
The server SHALL store only the public half of a passkey.

#### Scenario: Look into the database
- **WHEN** somebody reads the database
- **THEN** they find nothing with which they could sign in with a passkey

### Requirement: The title makes room for signing in
When a player starts the game and has to sign in, the logo SHALL slide up and the window for signing in or registering SHALL appear below it. If the screen has no room for both, the logo SHALL leave it while the window is open.

#### Scenario: Start without being signed in
- **WHEN** a player who is not signed in starts the game from the title
- **THEN** the logo slides up and the window for signing in appears below it

#### Scenario: Turn back
- **WHEN** the player closes the window without signing in
- **THEN** the logo slides back to its place and the game can be started again

#### Scenario: Phone held sideways
- **WHEN** the window opens on a screen that is too low for the logo and the window
- **THEN** the logo slides out of view and the window can be used in full

### Requirement: Attempts of others do not shut a player out
The server SHALL accept ten wrong passwords for an account within 15 minutes and SHALL count them apart for browsers in which somebody has signed in to it before, for whoever is signed in, and for all others.

#### Scenario: Somebody guesses
- **WHEN** ten wrong passwords for an account come from an unknown browser
- **THEN** unknown browsers have to wait, and the player can still sign in with a browser used before

#### Scenario: Guessing in a known browser
- **WHEN** ten wrong passwords come from browsers used before
- **THEN** these have to wait as well
