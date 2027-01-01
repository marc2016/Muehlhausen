# phone Specification

## Purpose

Defines the mobile phone of the player, which holds everything that is not needed all the time.

## Requirements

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

An app SHALL show how many tasks are open or messages were missed. The button of the phone SHALL show how many notifications the player has not seen.

#### Scenario: Two messages and three tasks
- **WHEN** two messages were missed and three tasks are open since the start
- **THEN** the apps show 2 and 3, and the button of the phone shows 2

### Requirement: The phone tells what is new

The game SHALL tell the player of new messages in the chat, of friends who come into the village, of a called vehicle that is there, of Taler from admins, of rain, snow or a thunderstorm that begins in some minutes, and of new tasks. A notification SHALL slide out of the button of the phone for some seconds, one at a time, with up to two buttons to act on it at once. At a computer the keys 4 and 5 SHALL press them. It SHALL NOT cover the player or the controller, and SHALL wait while something covers it. Tapping its text SHALL open the app it belongs to.

#### Scenario: A called car is there
- **WHEN** a called car has parked 60 metres away
- **THEN** a notification says so, and its button "Hinführen" leads the player there

#### Scenario: A friend comes
- **WHEN** a friend comes into the village
- **THEN** a notification offers to lead the player to them or to write

#### Scenario: A friend loses the connection
- **WHEN** a friend is gone for some seconds and comes back
- **THEN** there is no notification

#### Scenario: No longer true
- **WHEN** the player gets into the called car, or a task is over
- **THEN** its notification is gone, also from the list

#### Scenario: A thunderstorm comes
- **WHEN** a thunderstorm begins in ten minutes
- **THEN** a notification says so once, and it is gone when the thunderstorm is there

### Requirement: Notifications can be read later

The first screen of the phone SHALL lead to a list of the last notifications with their times, the unseen ones first. The list SHALL only be kept while the game is open. Opening it, or the app a notification belongs to, SHALL mark them as seen.

#### Scenario: Missed
- **WHEN** a player has missed three notifications and takes out the phone
- **THEN** it says that there are three, and a tap shows them

### Requirement: Players choose what the phone tells

In the options players SHALL choose for each topic whether its notifications are shown, only counted or left out. At first new tasks SHALL only be counted and everything else shown. The browser SHALL remember the choice.

#### Scenario: Only count the chat
- **WHEN** a player chooses "Zahl" for the chat and somebody writes
- **THEN** the button of the phone shows the number, and nothing appears over the map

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

### Requirement: An app shows the weather

The phone SHALL have an app "Wetter" with the weather and the temperature now, when rain or snow next begins or ends, the next eight hours and the next four days. At a computer the key U SHALL open it.

#### Scenario: Look at the next days

- **WHEN** a player opens "Wetter"
- **THEN** each of the next four days stands there with its weather, its lowest and its highest temperature

### Requirement: An app shows the timetables

The phone SHALL have an app "Fahrplan" that shows the lines on which players can ride along as a simple diagram, with every stop and the trains or buses on their way. Lines, stops and times SHALL follow from the timetable and the map. For each station it SHALL tell the next trains, where they go and when they leave; for each bus line, in the direction that the player chooses, it SHALL list the stops in order and about when the next bus is there. A button beside each stop SHALL lead the player there.

#### Scenario: Next train

- **WHEN** a player opens the app
- **THEN** the nearest station comes first, with its next train at the top and the time until it leaves

#### Scenario: A bus that is stuck in traffic

- **WHEN** a player looks at the stops of a bus
- **THEN** the times are given in whole minutes and called an estimate

#### Scenario: To the stop

- **WHEN** a player taps the button beside "Uelzen"
- **THEN** the phone is put away and the navigation leads to the station Uelzen

#### Scenario: The lines change

- **WHEN** a train stops at one more station of the map
- **THEN** the app shows that station without a change of its own
