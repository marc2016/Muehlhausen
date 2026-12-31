# small-screens Specification

## Purpose

Defines what the game shows on phones all the time, and the menu that holds the rest.

## Requirements

### Requirement: Small screens show only what is needed all the time

On touch screens and in small windows the game SHALL show only the street with the time, the mini map, the direction and distance of the errand, the controller, the credit of the map, one button each for the bag and the to-do list, and one menu button all the time. No display, question or message SHALL cover the player, upright or sideways.

#### Scenario: Smallest iPhone

- **WHEN** a player holds a phone with a page of 375 by 553 pixels upright
- **THEN** the character is visible, on foot and in a vehicle

#### Scenario: Read who waits

- **WHEN** the player taps the distance of the errand
- **THEN** the name and the street of the goal appear beside it until the next tap

#### Scenario: Large window with a mouse

- **WHEN** the game runs in a large window on a computer
- **THEN** all displays and buttons are on the screen and there is no menu button

### Requirement: One tap opens the bag

On small screens the button of the bag SHALL stand beside or below the menu button, and one tap SHALL open the bag. It SHALL hide while a villager asks something.

#### Scenario: Take a device in hand

- **WHEN** a player taps the button of the bag and then a device
- **THEN** the figure holds the device, after two taps

### Requirement: One menu holds the rest

The menu button SHALL open a menu that leads to the map of the village, the tents, the sound, the account of a player who is signed in and, for admins, the notes and the admin menu. It SHALL say the height, the season, the time and how many players are online.

#### Scenario: Open the map

- **WHEN** a player taps "Karte" in the menu
- **THEN** the menu closes and the map of the village opens

#### Scenario: Turn the music off

- **WHEN** a player taps the sound in the menu
- **THEN** the menu stays open and names the new choice

#### Scenario: Ordinary player

- **WHEN** a player who is no admin opens the menu
- **THEN** it offers neither notes nor the admin menu

### Requirement: Players show and hide displays

The menu SHALL have a switch each for the mini map, the place and time, the way to the errand and the help. The game SHALL remember them in the browser.

#### Scenario: Hide the mini map

- **WHEN** a player turns the mini map off and loads the page again
- **THEN** the mini map is still hidden, and the menu still leads to the map of the village

### Requirement: Help goes away by itself

A help text SHALL disappear when the player moves on or after some seconds.

#### Scenario: Stand still

- **WHEN** the player reads the help and does nothing for ten seconds
- **THEN** the help is gone

### Requirement: Turning the phone keeps the size

The game and all its displays SHALL fill the screen at their normal size after the phone is turned, however often. The size of the game SHALL NOT depend on a value that its own canvas can enlarge.

#### Scenario: Turn sideways and back

- **WHEN** a player turns the phone sideways and upright again
- **THEN** the displays and the controller are as large as before, and the game fills the screen

### Requirement: Displays keep clear of notch and home indicator

When the game has the whole screen, its picture SHALL reach all edges, and displays, controller, windows and the texts of the title SHALL keep clear of the notch, the round corners and the home indicator. In a browser with its bars the layout SHALL be the same as without such a phone.

#### Scenario: iPhone held sideways

- **WHEN** a player opens the game from the home screen and holds the phone sideways
- **THEN** the village fills the screen, and the joystick stands beside the notch, not under it

#### Scenario: Large menu on a small phone

- **WHEN** a player opens the menu, the bag or the map
- **THEN** the window lies completely in the free part of the screen

### Requirement: Displays and windows are never cut off or mixed up

Every window SHALL be reachable completely, if need be by scrolling, and names SHALL stay inside their buttons. While a villager asks something, messages and notices SHALL wait behind the question. On small screens a notice SHALL also wait for messages and help.

#### Scenario: Build a figure on a very small phone

- **WHEN** a player opens the avatar builder on an upright screen of 320 x 454 pixels
- **THEN** all tabs, choices and buttons are inside the window

#### Scenario: Question during a message

- **WHEN** a villager asks for help while a message is shown
- **THEN** only the question is shown until the player answers
