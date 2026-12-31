# Spec Delta

## ADDED Requirements

### Requirement: One tap opens the bag

On small screens the button of the bag SHALL stand beside or below the menu button, and one tap SHALL open the bag. It SHALL hide while a villager asks something.

#### Scenario: Take a device in hand

- **WHEN** a player taps the button of the bag and then a device
- **THEN** the figure holds the device, after two taps

## MODIFIED Requirements

### Requirement: Small screens show only what is needed all the time

On touch screens and in small windows the game SHALL show only the street with the time, the mini map, the direction and distance of the errand, the controller, the credit of the map, one button for the bag and one menu button all the time. No display, question or message SHALL cover the player, upright or sideways.

#### Scenario: Smallest iPhone

- **WHEN** a player holds a phone with a page of 375 by 553 pixels upright
- **THEN** the character is visible, on foot and in a vehicle

#### Scenario: Read who waits

- **WHEN** the player taps the distance of the errand
- **THEN** the name and the street of the goal appear beside it until the next tap

#### Scenario: Large window with a mouse

- **WHEN** the game runs in a large window on a computer
- **THEN** all displays and buttons are on the screen and there is no menu button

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
