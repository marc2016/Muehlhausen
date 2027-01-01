## ADDED Requirements

### Requirement: All menus are on the phone

The game SHALL show on the screen of the phone, on all screens, the notes, the admin menu, the figure, the tents, single photos, the shelves of the shop and the choices for cooking, brewing, planting, toys and loading a trailer. The mini map, the bag, the quick buttons and the controls SHALL stay outside. The large map of big screens and the admin area SHALL keep their own windows.

#### Scenario: Cook at a fire

- **WHEN** a player chooses to cook at a fire
- **THEN** the dishes are on the screen of the phone

#### Scenario: Walk away from the fire

- **WHEN** the player at a computer walks away while the dishes are shown
- **THEN** the phone is put away

#### Scenario: Before the game

- **WHEN** a new player builds the figure at the title
- **THEN** it is shown without a phone

### Requirement: Apps have keys

At a computer the tasks, the chat, the tents, the sound, the notes, the admin menu and the map SHALL each have a key, which their apps SHALL show. The key of an app SHALL open it, and SHALL put the phone away while it shows this app. No other buttons for them SHALL stand on the page, except for the quick buttons and the mini map.

#### Scenario: Open and close the tasks

- **WHEN** a player presses J twice
- **THEN** the phone shows the tasks and is put away again

#### Scenario: Change the sound without the phone

- **WHEN** a player presses M
- **THEN** the button of the phone says for a moment what is chosen now

## MODIFIED Requirements

### Requirement: The phone holds the apps

A button above the one of the bag and the key P SHALL take out a phone that shows the map of the village, the tasks, the photos, the tents, the figure, the sound, the options, the account, the chat while there is a connection, the friends of a player who is signed in and, for admins, the notes and the admin menu. The first screen SHALL show the place and the time.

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

### Requirement: The account is on the phone

For a player who is signed in the app "Konto" SHALL show the whole account menu on the screen of the phone. It SHALL also load a game with an old code. Without an account the app SHALL say where the game is kept.

#### Scenario: Sign out on the phone

- **WHEN** a signed-in player opens "Konto" on the phone
- **THEN** signing out, the mail address, the passkeys, the password and the deletion of the account are on its screen, and the bar at the edge leads back to all apps

#### Scenario: Wrong password

- **WHEN** the player enters a wrong password at the end of the menu
- **THEN** the screen scrolls to the message that says so

#### Scenario: Back to the title

- **WHEN** a signed-in player presses "Zum Titelbild"
- **THEN** the game is saved and the title is shown, and the player is still signed in

#### Scenario: Admin

- **WHEN** an admin opens "Konto"
- **THEN** it leads to the admin menu of the game and to the admin area, and other players do not see the admin menu
