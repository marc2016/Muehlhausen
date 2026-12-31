# phone Specification

## Purpose

Defines the mobile phone of the player, which holds everything that is not needed all the time.

## Requirements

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

### Requirement: One way back and one way out

Each app on the screen SHALL have a button back to all apps and one that puts the phone away. Escape, P and a tap beside the phone on small screens SHALL put it away, too. The bag and the phone SHALL NOT be open at once.

#### Scenario: From the tasks to the chat
- **WHEN** a player looks at the tasks and presses the bar at the edge of the phone
- **THEN** all apps are shown again

### Requirement: The game goes on beside the phone

On large screens the phone SHALL stand in the corner without covering the player, and the player SHALL be able to walk on.

#### Scenario: Walk with the list open
- **WHEN** a player at a computer opens the tasks and holds the key D
- **THEN** the figure walks to the right

### Requirement: Numbers say what waits

An app SHALL show how many tasks are open or messages were missed, and the button of the phone SHALL show the sum.

#### Scenario: Two messages and three tasks
- **WHEN** two messages were missed and three tasks are open
- **THEN** the button of the phone shows 5

### Requirement: Players choose quick buttons

In the options players SHALL be able to give up to three apps or devices from the bag a button below the one of the bag. At first the tasks SHALL have one. The browser SHALL remember the choice. The quick button of an app SHALL open the phone with it, that of a device SHALL take it in hand or put it away, and that of the skateboard or the skates SHALL ride off or pack them up.

#### Scenario: Skateboard at hand
- **WHEN** a player has chosen the skateboard and taps its button where there is room
- **THEN** the figure rides off, and the next tap packs the skateboard up

#### Scenario: A fourth button
- **WHEN** three buttons are chosen and the player turns on another
- **THEN** it stays off, and the options say that no more than three fit

### Requirement: An app calls vehicles

The phone SHALL hold an app "Rufen" with which players call vehicles. It SHALL be possible to give it a quick button.

#### Scenario: Open it
- **WHEN** a player taps "Rufen" on the first screen
- **THEN** the vehicles that can be called are shown

### Requirement: The account is on the phone

For a player who is signed in the app "Konto" SHALL show the whole account menu on the screen of the phone. The button "Konto" in the bag SHALL take out the phone with it.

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
