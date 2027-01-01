# small-screens Specification

## Purpose

Defines what the game shows on phones all the time, and the menu that holds the rest.

## Requirements

### Requirement: Small screens show only what is needed all the time

On touch screens and in small windows the game SHALL show only the street with the time, the weather and the temperature, the mini map, the row of pretzels, the direction and distance of the errand, the controller, the credit of the map, the button of the phone, the button of the bag and the quick buttons all the time. No display, question or message SHALL cover the player, upright or sideways.

#### Scenario: Smallest iPhone

- **WHEN** a player holds a phone with a page of 375 by 553 pixels upright
- **THEN** the character is visible, on foot and in a vehicle

#### Scenario: Read who waits

- **WHEN** the player taps the distance of the errand
- **THEN** the name and the street of the goal appear beside it until the next tap

#### Scenario: Large window with a mouse

- **WHEN** the game runs in a large window on a computer
- **THEN** all displays and buttons are on the screen and the phone opens in the corner

### Requirement: One tap opens the bag

On small screens the button of the bag SHALL stand beside or below the button of the phone, and one tap SHALL open the bag. It SHALL hide while a villager asks something.

#### Scenario: Take a device in hand

- **WHEN** a player taps the button of the bag and then a device
- **THEN** the figure holds the device, after two taps

### Requirement: Players show and hide displays

On small screens the options of the phone SHALL have a switch each for the mini map, the row of pretzels, the place and time, the way to the errand and the help. The game SHALL remember them in the browser.

#### Scenario: Hide the mini map

- **WHEN** a player turns the mini map off and loads the page again
- **THEN** the mini map is still hidden, and the phone still leads to the map of the village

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

- **WHEN** a player takes out the phone, or opens the bag or the map
- **THEN** the window lies completely in the free part of the screen

### Requirement: Displays and windows are never cut off or mixed up

Every window SHALL be reachable completely, if need be by scrolling, and names SHALL stay inside their buttons. While a villager asks something, messages and notices SHALL wait behind the question. On small screens a notice SHALL also wait for messages and help.

#### Scenario: Build a figure on a very small phone

- **WHEN** a player opens the avatar builder on an upright screen of 320 x 454 pixels
- **THEN** all tabs, choices and buttons are inside the window

#### Scenario: Question during a message

- **WHEN** a villager asks for help while a message is shown
- **THEN** only the question is shown until the player answers

### Requirement: Buttons have icons and even widths

Every button SHALL show an icon or a picture, on all screens, on the account page and in the admin area. Names that can be tapped and choices of a colour need none. Buttons that stand together in a group SHALL be equally wide, and their texts SHALL fit on phones with a page of 320 by 454 pixels.

#### Scenario: A button changes its text

- **WHEN** a button gets another text while it is shown
- **THEN** it still has an icon

#### Scenario: Something can be done at a place

- **WHEN** the player stands beside an animal
- **THEN** the button "Streicheln" shows a hand, also on the controller of touch screens

### Requirement: Buttons have keys at a computer

At a computer, everything that can be done at a place and every button at the edge of the screen SHALL have a key, and the button SHALL show it. Two actions offered at once SHALL NOT share a key. Keys SHALL do nothing in the game while the player writes. Touch screens SHALL NOT show keys.

#### Scenario: Stroking an animal by key

- **WHEN** a player at a computer stands beside an animal and presses the key shown on the button for stroking it
- **THEN** the character strokes the animal

#### Scenario: Writing in the chat

- **WHEN** the player writes letters in the chat that are also keys of the game
- **THEN** they only appear in the message

### Requirement: Icons without text are centred

An icon that is shown in a button without text SHALL stand in the middle of the button, on all screens.

#### Scenario: Buttons at the edge of a phone

- **WHEN** a player looks at the buttons for the phone, the bag and the quick buttons on a phone
- **THEN** each icon has the same distance to the left and right edge of its button
